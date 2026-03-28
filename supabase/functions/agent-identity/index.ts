import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

async function generateKeyPair(): Promise<{ publicKeyMultibase: string; privateKeyHash: string }> {
  const keyPair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );
  const publicKeyRaw = await crypto.subtle.exportKey("raw", keyPair.publicKey);
  const publicKeyBytes = new Uint8Array(publicKeyRaw);
  // z prefix = base58btc multibase prefix (simplified as hex for compatibility)
  const publicKeyMultibase = "z" + Array.from(publicKeyBytes).map(b => b.toString(16).padStart(2, "0")).join("");

  const privateKeyRaw = await crypto.subtle.exportKey("pkcs8", keyPair.privateKey);
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest("SHA-256", new Uint8Array(privateKeyRaw));
  const privateKeyHash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");

  return { publicKeyMultibase, privateKeyHash };
}

function buildDIDDocument(agentId: string, agent: any, publicKeyMultibase: string, complianceCerts: string[], policyLineage: any, environments: any[]) {
  const did = `did:nzube:agent:${agentId}`;
  return {
    "@context": ["https://www.w3.org/ns/did/v1", "https://nzube.xyz/ns/asi/v1"],
    id: did,
    controller: "did:nzube:org:default",
    verificationMethod: [{
      id: `${did}#key-1`,
      type: "EcdsaSecp256r1VerificationKey2019",
      controller: did,
      publicKeyMultibase,
    }],
    authentication: [`${did}#key-1`],
    assertionMethod: [`${did}#key-1`],
    service: [{
      id: `${did}#governance-gate`,
      type: "NzubeGovernanceGate",
      serviceEndpoint: `${Deno.env.get("SUPABASE_URL")}/functions/v1/submit-change`,
    }],
    "nzube:trustScore": agent.trust_score,
    "nzube:trustLevel": agent.trust_level,
    "nzube:complianceCerts": complianceCerts,
    "nzube:policyLineage": policyLineage,
    "nzube:authorizedScopes": {
      resources: agent.authorized_resources || [],
      environments: (agent.authorized_environments || []).map((eId: string) => {
        const env = environments.find((e: any) => e.id === eId);
        return env ? `did:nzube:env:${env.name}` : `did:nzube:env:${eId}`;
      }),
    },
    "nzube:status": agent.status,
    created: agent.created_at,
    updated: new Date().toISOString(),
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const url = new URL(req.url);
  const pathParts = url.pathname.split("/").filter(Boolean);
  // Routes: POST /agent-identity (generate), GET /agent-identity?agent_id=X (resolve), POST /agent-identity/credential (issue VC)

  try {
    // Authenticate caller
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check admin role
    const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").single();
    if (!roleData) {
      return new Response(JSON.stringify({ error: "Admin access required" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: environments } = await supabase.from("environments").select("id, name");

    // ── RESOLVE: GET with agent_id ──
    if (req.method === "GET") {
      const agentId = url.searchParams.get("agent_id");
      if (!agentId) {
        return new Response(JSON.stringify({ error: "agent_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const { data: didDoc } = await supabase
        .from("agent_did_documents")
        .select("*")
        .eq("agent_id", agentId)
        .single();

      if (!didDoc) {
        return new Response(JSON.stringify({ error: "DID document not found. Generate one first." }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // Also fetch active VCs
      const { data: credentials } = await supabase
        .from("verifiable_credentials")
        .select("*")
        .eq("agent_id", agentId)
        .eq("status", "active");

      return new Response(JSON.stringify({ did_document: didDoc.did_document, did: didDoc.did, compliance_certs: didDoc.compliance_certs, policy_lineage: didDoc.policy_lineage, credentials: credentials || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── POST: Generate DID or Issue VC ──
    if (req.method === "POST") {
      const body = await req.json();

      // Issue Verifiable Credential for agent loan
      if (body.action === "issue_credential") {
        const { agent_id, source_environment_id, target_environment_id, expires_hours } = body;
        if (!agent_id || !source_environment_id || !target_environment_id) {
          return new Response(JSON.stringify({ error: "agent_id, source_environment_id, target_environment_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }

        // Fetch agent and its DID
        const { data: agent } = await supabase.from("agents").select("*").eq("id", agent_id).single();
        if (!agent) {
          return new Response(JSON.stringify({ error: "Agent not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        const { data: didDoc } = await supabase.from("agent_did_documents").select("did").eq("agent_id", agent_id).single();
        if (!didDoc) {
          return new Response(JSON.stringify({ error: "Agent has no DID. Generate one first." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }

        const sourceEnv = (environments || []).find((e: any) => e.id === source_environment_id);
        const targetEnv = (environments || []).find((e: any) => e.id === target_environment_id);
        const issuerDid = `did:nzube:env:${sourceEnv?.name || source_environment_id}`;
        const expiresAt = expires_hours ? new Date(Date.now() + expires_hours * 3600000).toISOString() : null;

        // Build claims — trust score and compliance certs exposed, no private weights
        const claims = {
          trustScore: agent.trust_score,
          trustLevel: agent.trust_level,
          complianceCerts: (didDoc as any).compliance_certs || [],
          authorizedResources: agent.authorized_resources || [],
          sourceEnvironment: sourceEnv?.name || source_environment_id,
          targetEnvironment: targetEnv?.name || target_environment_id,
          loanedAt: new Date().toISOString(),
          loanedBy: user.email,
        };

        // Compute proof hash
        const encoder = new TextEncoder();
        const proofInput = JSON.stringify({ issuer: issuerDid, subject: didDoc.did, claims });
        const proofHash = await crypto.subtle.digest("SHA-256", encoder.encode(proofInput));
        const proofHex = Array.from(new Uint8Array(proofHash)).map(b => b.toString(16).padStart(2, "0")).join("");

        const proof = {
          type: "Sha256HmacSignature2024",
          created: new Date().toISOString(),
          verificationMethod: `${issuerDid}#governance-key`,
          proofPurpose: "assertionMethod",
          proofValue: proofHex,
        };

        const { data: vc, error: vcError } = await supabase.from("verifiable_credentials").insert({
          agent_id,
          issuer_did: issuerDid,
          subject_did: didDoc.did,
          credential_type: "AgentLoanCredential",
          source_environment_id,
          target_environment_id,
          claims,
          proof,
          expires_at: expiresAt,
        }).select().single();

        if (vcError) {
          return new Response(JSON.stringify({ error: vcError.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }

        return new Response(JSON.stringify({ credential: vc, message: "Verifiable Credential issued successfully" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Generate DID document
      const { agent_id, compliance_certs, policy_lineage } = body;
      if (!agent_id) {
        return new Response(JSON.stringify({ error: "agent_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const { data: agent } = await supabase.from("agents").select("*").eq("id", agent_id).single();
      if (!agent) {
        return new Response(JSON.stringify({ error: "Agent not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const certs = compliance_certs || [];
      const lineage = policy_lineage || { lastGovernedBy: "did:nzube:org:default", policyVersion: "v1", governanceMode: "enforce" };

      const { publicKeyMultibase } = await generateKeyPair();
      const did = `did:nzube:agent:${agent_id}`;
      const didDocument = buildDIDDocument(agent_id, agent, publicKeyMultibase, certs, lineage, environments || []);

      // Upsert
      const { data: existing } = await supabase.from("agent_did_documents").select("id").eq("agent_id", agent_id).single();
      if (existing) {
        await supabase.from("agent_did_documents").update({
          did_document: didDocument,
          public_key_multibase: publicKeyMultibase,
          compliance_certs: certs,
          policy_lineage: lineage,
          updated_at: new Date().toISOString(),
        }).eq("agent_id", agent_id);
      } else {
        await supabase.from("agent_did_documents").insert({
          agent_id,
          did,
          did_document: didDocument,
          public_key_multibase: publicKeyMultibase,
          compliance_certs: certs,
          policy_lineage: lineage,
        });
      }

      return new Response(JSON.stringify({ did, did_document: didDocument, message: "DID document generated" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    console.error("agent-identity error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
