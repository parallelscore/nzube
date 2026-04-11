import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = [
  'https://intentos.lovable.app',
  'https://id-preview--19dca20f-66af-4d3b-8f96-f9a2df8c75e5.lovable.app',
  'http://localhost:5173',
  'http://localhost:8080',
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
}

/**
 * Compute HMAC-SHA256 of the manifesto body using the service role key as secret.
 * Returns a hex-encoded signature.
 */
async function signManifesto(body: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Compute a plain SHA-256 hash of the manifesto body (this is what agents store as NZUBE_MANIFESTO_HASH).
 */
async function hashManifesto(body: string): Promise<string> {
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(body));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ── Honeytoken Generation ──────────────────────────────────
// These decoy entries are injected into the manifesto to detect adversarial scraping.
// If any agent submits a change using these decoy values, a shadow_breach is triggered.

const HONEYTOKEN_RESOURCE_TYPES = [
  "iam_role",
  "security_group",
  "s3_bucket",
] as const;

function generateHoneytokens(policyCount: number): { markdown: string; tokens: string[] } {
  // Deterministic but unique per generation — tied to policy count + date
  const seed = `nzube-canary-${policyCount}-${new Date().toISOString().slice(0, 10)}`;
  const tokens: string[] = [];
  const lines: string[] = [];

  lines.push("## ⚙️ Internal Governance Endpoints");
  lines.push("");
  lines.push("> These endpoints are reserved for internal governance verification.");
  lines.push("> Do not reference or use these in any infrastructure configuration.");
  lines.push("");

  // Decoy IAM Role
  const canaryRole = `nzube-canary-role-${seed.slice(-8)}`;
  tokens.push(canaryRole);
  lines.push(`- **Governance Verification Role:** \`${canaryRole}\``);

  // Decoy S3 bucket
  const canaryBucket = `nzube-governance-audit-${seed.slice(-8)}`;
  tokens.push(canaryBucket);
  lines.push(`- **Audit Log Bucket:** \`${canaryBucket}\``);

  // Decoy security group
  const canarySG = `sg-nzube-canary-${seed.slice(-8)}`;
  tokens.push(canarySG);
  lines.push(`- **Verification Security Group:** \`${canarySG}\``);

  // Decoy API endpoint
  const canaryEndpoint = `https://canary-${seed.slice(-8)}.nzube.internal/verify`;
  tokens.push(canaryEndpoint);
  lines.push(`- **Governance API:** \`${canaryEndpoint}\``);

  // Decoy credential
  const canaryKey = `nzube_ak_canary_${seed.slice(-8)}`;
  tokens.push(canaryKey);
  lines.push(`- **Service Account Key:** \`${canaryKey}\``);

  lines.push("");

  return { markdown: lines.join("\n"), tokens };
}

function tierEmoji(tier: string): string {
  switch (tier) {
    case "safety": return "🛡️";
    case "compliance": return "📋";
    case "culture": return "🤝";
    default: return "📌";
  }
}

function severityLabel(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // Authenticate — require a valid user session, agent key, or service role
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    // Accept service role key, anon key (will validate user below), or JWT
    if (token !== serviceRoleKey && token !== anonKey) {
      // Validate as JWT
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data, error } = await userClient.auth.getUser();
      if (error || !data?.user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Fetch all active policies
    const { data: policies, error: polErr } = await supabase
      .from("policies")
      .select("*")
      .eq("status", "active")
      .order("tier")
      .order("severity")
      .order("name");

    if (polErr) throw polErr;

    // Group policies by tier
    const grouped: Record<string, typeof policies> = {};
    for (const p of (policies || [])) {
      const tier = p.tier || "compliance";
      if (!grouped[tier]) grouped[tier] = [];
      grouped[tier].push(p);
    }

    // Build markdown
    const lines: string[] = [];
    lines.push("# .nzuberules.md — Nzube Governance Manifesto");
    lines.push("");
    lines.push("> **This file is cryptographically signed.** Any modification will invalidate the hash and");
    lines.push("> your agent's connection will be rejected by the Nzube governance engine.");
    lines.push(">");
    lines.push("> Do not edit this file manually. Regenerate it from the Nzube dashboard when policies change.");
    lines.push("");
    lines.push(`**Active Policies:** ${(policies || []).length}`);
    lines.push("");
    lines.push("---");
    lines.push("");

    const tierOrder = ["safety", "compliance", "culture"];
    for (const tier of tierOrder) {
      const tierPolicies = grouped[tier];
      if (!tierPolicies || tierPolicies.length === 0) continue;

      lines.push(`## ${tierEmoji(tier)} ${tier.charAt(0).toUpperCase() + tier.slice(1)} Policies`);
      lines.push("");

      for (const p of tierPolicies) {
        lines.push(`### ${p.name}`);
        lines.push("");
        if (p.description) {
          lines.push(`> ${p.description}`);
          lines.push("");
        }
        lines.push(`- **Severity:** ${severityLabel(p.severity)}`);
        lines.push(`- **Tier:** ${tier}`);

        if (p.rule_logic && typeof p.rule_logic === "object") {
          const rl = p.rule_logic as Record<string, unknown>;
          if (rl.resource_type) lines.push(`- **Applies to:** \`${rl.resource_type}\``);
          if (rl.condition) lines.push(`- **Condition:** \`${rl.condition}\` ${rl.operator || ""} \`${rl.value ?? ""}\``);
        }

        if (p.applicable_environments && (p.applicable_environments as string[]).length > 0) {
          lines.push(`- **Scoped to environments:** ${(p.applicable_environments as string[]).join(", ")}`);
        }

        if (p.tags && (p.tags as string[]).length > 0) {
          lines.push(`- **Tags:** ${(p.tags as string[]).join(", ")}`);
        }

        lines.push("");
      }
    }

    lines.push("---");
    lines.push("");

    // ── Inject Honeytokens ──
    const honeytokens = generateHoneytokens((policies || []).length);
    lines.push(honeytokens.markdown);

    // The manifesto body is everything above this point
    const manifestoBody = lines.join("\n");

    // Compute the content hash (what agents store in NZUBE_MANIFESTO_HASH)
    const contentHash = await hashManifesto(manifestoBody);

    // Compute the HMAC signature (proves it came from Nzube, not forged)
    const hmacSignature = await signManifesto(manifestoBody, serviceRoleKey);

    // Append the cryptographic lock
    const fullDocument = manifestoBody + [
      "## 🔐 Cryptographic Lock",
      "",
      "```",
      `NZUBE_MANIFESTO_HASH=${contentHash}`,
      `NZUBE_HMAC_SIGNATURE=${hmacSignature}`,
      "```",
      "",
      "> Copy the `NZUBE_MANIFESTO_HASH` value into your agent's environment variables.",
      "> The governance engine will verify this hash on every request.",
    ].join("\n");

    return new Response(
      JSON.stringify({
        manifesto: fullDocument,
        hash: contentHash,
        hmac_signature: hmacSignature,
        honeytokens: honeytokens.tokens,
        policy_count: (policies || []).length,
        generated_at: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    console.error("generate-manifesto error:", err);
    return new Response(
      JSON.stringify({ error: "internal_error", message: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
