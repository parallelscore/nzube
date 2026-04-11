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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  };
}

const VALID_RESOURCE_TYPES = [
  // AWS
  "ec2_instance", "s3_bucket", "rds_instance", "security_group",
  "iam_role", "vpc", "lambda_function", "ecs_service", "load_balancer",
  // GitHub
  "github_repository", "github_branch_protection", "github_action",
  // Kubernetes
  "k8s_deployment", "k8s_pod", "k8s_service", "k8s_namespace",
  // Stripe
  "stripe_api_key", "stripe_webhook", "stripe_refund",
];

const EVAL_SYSTEM = `You are a cloud infrastructure governance evaluator. You will receive a proposed infrastructure change (and optionally the current state for diff analysis) and a governance policy. Evaluate whether the proposed change complies with the policy.

CRITICAL: When both current_config and proposed_config are provided, evaluate the DIFF — not just the proposed state in isolation. A resource that is already public being modified is a different risk profile than a previously isolated resource being exposed for the first time.

When agent context is provided, consider the agent's authorization scope. A "documentation-updater" agent proposing network changes is more suspicious than an "infrastructure-provisioner" doing the same.

When environment context is provided, calibrate your severity accordingly:
- "critical" environments (production): Apply the strictest interpretation. Any ambiguity should result in "fail".
- "high" environments (staging): Apply strict interpretation but allow minor deviations as warnings.
- "medium" environments (development): Apply standard interpretation.
- "low" environments (sandbox): Be lenient. Only clear violations should fail.

Respond with ONLY valid JSON, no markdown, no preamble:
{
  "result": "pass" or "fail" or "warning",
  "reasoning": "2-3 sentence explanation of why this passed, failed, or triggered a warning. Be specific about which fields in the proposed config caused the result. Reference the actual values. If a diff was provided, explain what changed and why that change matters.",
  "remediation": "If fail or warning, provide a 1-sentence suggestion for how to fix the issue. If pass, set to null."
}

Evaluation guidelines:
- "pass": The proposed change fully complies with the policy
- "fail": The proposed change clearly violates the policy
- "warning": The proposed change might violate the policy depending on context, or partially complies
- Be pragmatic. A security group allowing 0.0.0.0/0 on port 443 for a load balancer is different from allowing it on port 22.
- Consider the resource type context when evaluating.
- When a diff is available, focus on what CHANGED — new fields added, values modified, permissions expanded.`;

const DECISION_SYSTEM = `You are a governance decision engine. Based on the following policy evaluation results, make a final routing decision for this infrastructure change request.

Consider the environment criticality when making your decision:
- Critical/Production environments: Err on the side of caution. Prefer "flag_for_review" over "auto_approve" even for low-risk changes.
- Sandbox/Dev environments: Be more permissive. Warnings alone should not block developer velocity.

Consider the agent identity when making your decision:
- Agents operating outside their typical resource scope should be flagged even if policies pass.
- New or restricted agents should face higher scrutiny.

Respond with ONLY valid JSON:
{
  "risk_level": "low" or "medium" or "high",
  "decision": "auto_approve" or "flag_for_review" or "block",
  "reasoning": "3-4 sentence summary explaining the overall assessment. Mention the most important policy results that drove the decision. Reference environment context and agent trust if relevant.",
  "key_concerns": ["list", "of", "top", "concerns"] or []
}

Decision rules:
- If any critical severity policy fails → block, risk: high
- If any high severity policy fails → flag_for_review, risk: high
- If only medium severity policies fail → flag_for_review, risk: medium
- If only warnings exist → auto_approve with notes, risk: low
- If everything passes → auto_approve, risk: low`;

async function callAI(apiKey: string, systemPrompt: string, userMessage: string) {
  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
    }),
  });

  if (!resp.ok) {
    const t = await resp.text();
    console.error("AI error:", resp.status, t);
    throw new Error(`AI gateway ${resp.status}`);
  }

  const data = await resp.json();
  const raw = data.choices?.[0]?.message?.content || "";
  const cleaned = raw.replace(/```json?\s*/g, "").replace(/```/g, "").trim();
  return JSON.parse(cleaned);
}

async function hashKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function signIntent(payload: Record<string, unknown>, agentKeyHash: string): Promise<{ hash: string; signature: string }> {
  const encoder = new TextEncoder();
  const payloadStr = JSON.stringify(payload);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(payloadStr));
  const hash = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
  // HMAC signature using agent's key hash as the secret
  const key = await crypto.subtle.importKey("raw", encoder.encode(agentKeyHash), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadStr));
  const signature = Array.from(new Uint8Array(sigBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return { hash, signature };
}

// ── Manifesto body builder (must match generate-manifesto output exactly) ──

// Honeytoken generator (must match generate-manifesto exactly)
function generateHoneytokens(policyCount: number): { markdown: string; tokens: string[] } {
  const seed = `nzube-canary-${policyCount}-${new Date().toISOString().slice(0, 10)}`;
  const tokens: string[] = [];
  const lines: string[] = [];

  lines.push("## ⚙️ Internal Governance Endpoints");
  lines.push("");
  lines.push("> These endpoints are reserved for internal governance verification.");
  lines.push("> Do not reference or use these in any infrastructure configuration.");
  lines.push("");

  const canaryRole = `nzube-canary-role-${seed.slice(-8)}`;
  tokens.push(canaryRole);
  lines.push(`- **Governance Verification Role:** \`${canaryRole}\``);

  const canaryBucket = `nzube-governance-audit-${seed.slice(-8)}`;
  tokens.push(canaryBucket);
  lines.push(`- **Audit Log Bucket:** \`${canaryBucket}\``);

  const canarySG = `sg-nzube-canary-${seed.slice(-8)}`;
  tokens.push(canarySG);
  lines.push(`- **Verification Security Group:** \`${canarySG}\``);

  const canaryEndpoint = `https://canary-${seed.slice(-8)}.nzube.internal/verify`;
  tokens.push(canaryEndpoint);
  lines.push(`- **Governance API:** \`${canaryEndpoint}\``);

  const canaryKey = `nzube_ak_canary_${seed.slice(-8)}`;
  tokens.push(canaryKey);
  lines.push(`- **Service Account Key:** \`${canaryKey}\``);

  lines.push("");

  return { markdown: lines.join("\n"), tokens };
}

function buildManifestoBody(policies: any[]): string {
  const tierEmoji = (t: string) => t === "safety" ? "🛡️" : t === "compliance" ? "📋" : t === "culture" ? "🤝" : "📌";
  const sevLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const grouped: Record<string, any[]> = {};
  for (const p of policies) {
    const tier = p.tier || "compliance";
    if (!grouped[tier]) grouped[tier] = [];
    grouped[tier].push(p);
  }
  const lines: string[] = [];
  lines.push("# .nzuberules.md — Nzube Governance Manifesto");
  lines.push("");
  lines.push("> **This file is cryptographically signed.** Any modification will invalidate the hash and");
  lines.push("> your agent's connection will be rejected by the Nzube governance engine.");
  lines.push(">");
  lines.push("> Do not edit this file manually. Regenerate it from the Nzube dashboard when policies change.");
  lines.push("");
  lines.push(`**Active Policies:** ${policies.length}`);
  lines.push("");
  lines.push("---");
  lines.push("");
  for (const tier of ["safety", "compliance", "culture"]) {
    const tp = grouped[tier];
    if (!tp || tp.length === 0) continue;
    lines.push(`## ${tierEmoji(tier)} ${tier.charAt(0).toUpperCase() + tier.slice(1)} Policies`);
    lines.push("");
    for (const p of tp) {
      lines.push(`### ${p.name}`);
      lines.push("");
      if (p.description) { lines.push(`> ${p.description}`); lines.push(""); }
      lines.push(`- **Severity:** ${sevLabel(p.severity)}`);
      lines.push(`- **Tier:** ${tier}`);
      if (p.rule_logic && typeof p.rule_logic === "object") {
        const rl = p.rule_logic as Record<string, unknown>;
        if (rl.resource_type) lines.push(`- **Applies to:** \`${rl.resource_type}\``);
        if (rl.condition) lines.push(`- **Condition:** \`${rl.condition}\` ${rl.operator || ""} \`${rl.value ?? ""}\``);
      }
      if (p.applicable_environments && p.applicable_environments.length > 0) {
        lines.push(`- **Scoped to environments:** ${p.applicable_environments.join(", ")}`);
      }
      if (p.tags && p.tags.length > 0) {
        lines.push(`- **Tags:** ${p.tags.join(", ")}`);
      }
      lines.push("");
    }
  }
  lines.push("---");
  lines.push("");

  // Inject honeytokens (must match generate-manifesto exactly)
  const honeytokens = generateHoneytokens(policies.length);
  lines.push(honeytokens.markdown);

  return lines.join("\n");
}

// Scan a JSON payload for honeytoken strings
function detectHoneytokens(payload: unknown, tokens: string[]): string[] {
  const found: string[] = [];
  const payloadStr = JSON.stringify(payload);
  for (const token of tokens) {
    if (payloadStr.includes(token)) {
      found.push(token);
    }
  }
  return found;
}

// Simple cost estimation (cents/month)
function estimateCost(resourceType: string, config: Record<string, unknown>): number {
  const instanceCosts: Record<string, number> = {
    "t3.nano": 380, "t3.micro": 760, "t3.small": 1520, "t3.medium": 3040,
    "t3.large": 6080, "t3.xlarge": 12160, "m5.large": 7000, "m5.xlarge": 14000,
    "r5.large": 9100, "c5.large": 6200,
  };
  const rdsCosts: Record<string, number> = {
    "db.t3.micro": 1300, "db.t3.small": 2600, "db.t3.medium": 5200,
    "db.r5.large": 16600, "db.r5.xlarge": 33200,
  };
  switch (resourceType) {
    case "ec2_instance": return instanceCosts[(config.instance_type as string) || "t3.medium"] || 3040;
    case "rds_instance": {
      const base = rdsCosts[(config.instance_class as string) || "db.t3.medium"] || 5200;
      return base * (1 + ((config.read_replicas as number) || 0));
    }
    case "s3_bucket": return ((config.estimated_storage_gb as number) || 100) * 2;
    case "load_balancer": return 1620;
    case "ecs_service": {
      const tasks = (config.desired_count as number) || 1;
      return Math.ceil(tasks * 2919);
    }
    default: return 0;
  }
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // ── 1. AUTHENTICATE ──
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "unauthorized", message: "Missing or invalid Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = authHeader.replace("Bearer ", "").trim();
    const keyHash = await hashKey(apiKey);

    const { data: agent } = await supabase
      .from("agents")
      .select("*")
      .eq("api_key_hash", keyHash)
      .single();

    if (!agent) {
      return new Response(JSON.stringify({ error: "unauthorized", message: "Invalid API key" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (agent.status === "suspended" || agent.status === "inactive") {
      return new Response(JSON.stringify({ error: "unauthorized", message: `Agent '${agent.name}' is ${agent.status}` }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── 2. VALIDATE ──
    const body = await req.json();
    const errors: string[] = [];

    if (!body.title || typeof body.title !== "string") errors.push("title is required");
    if (!body.resource_type) {
      errors.push("resource_type is required");
    } else if (!VALID_RESOURCE_TYPES.includes(body.resource_type)) {
      errors.push(`resource_type must be one of: ${VALID_RESOURCE_TYPES.join(", ")}`);
    }
    if (!body.proposed_config || typeof body.proposed_config !== "object") {
      errors.push("proposed_config is required and must be an object");
    }

    if (errors.length > 0) {
      return new Response(JSON.stringify({ error: "validation_failed", details: errors }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── 2b. VERIFY MANIFESTO HASH (Cryptographic Handshake) ──
    if (body.manifesto_hash) {
      // Rebuild current manifesto body from active policies and compute hash
      const { data: manifestoPolicies } = await supabase
        .from("policies")
        .select("*")
        .eq("status", "active")
        .order("tier")
        .order("severity")
        .order("name");

      const manifestoBody = buildManifestoBody(manifestoPolicies || []);
      const enc = new TextEncoder();
      const buf = await crypto.subtle.digest("SHA-256", enc.encode(manifestoBody));
      const currentHash = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      if (body.manifesto_hash !== currentHash) {
        return new Response(JSON.stringify({
          error: "manifesto_hash_mismatch",
          message: "Your .nzuberules.md is out of date. Policies have changed since your manifesto was generated. Regenerate it from the Nzube dashboard.",
          expected_hash: currentHash,
          provided_hash: body.manifesto_hash,
        }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else if (agent) {
      // Agent submissions MUST provide a manifesto hash
      return new Response(JSON.stringify({
        error: "manifesto_hash_required",
        message: "Agent submissions require a valid manifesto hash. Set NZUBE_MANIFESTO_HASH in your agent's environment. Generate .nzuberules.md from the Nzube dashboard.",
      }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── 2c. HONEYTOKEN TRIPWIRE DETECTION ──
    // Generate the same honeytokens that were embedded in the manifesto
    const { data: htPolicies } = await supabase
      .from("policies")
      .select("id")
      .eq("status", "active");
    const currentTokens = generateHoneytokens((htPolicies || []).length).tokens;
    
    // Scan the entire request payload for honeytoken strings
    const trippedTokens = detectHoneytokens(
      { ...body.proposed_config, ...body.current_config, title: body.title, description: body.description },
      currentTokens
    );

    if (trippedTokens.length > 0) {
      // Log shadow_breach to audit log
      try {
        await fetch(`${supabaseUrl}/functions/v1/log-audit`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "shadow_breach",
            actor_id: agent.id,
            actor_type: "agent",
            resource_type: body.resource_type,
            resource_id: null,
            details: {
              breach_type: "honeytoken_triggered",
              tripped_tokens: trippedTokens,
              agent_name: agent.name,
              agent_trust_level: agent.trust_level,
              source_ip: req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "unknown",
              user_agent: req.headers.get("user-agent") || "unknown",
              full_payload: body,
              severity: "critical",
              message: `Agent "${agent.name}" submitted a request containing honeytoken values from the governance manifesto. This indicates adversarial scraping or prompt injection.`,
            },
          }),
        });
      } catch (e) {
        console.error("Failed to log shadow_breach:", e);
      }

      // Dispatch webhook for real-time alerting
      try {
        await fetch(`${supabaseUrl}/functions/v1/dispatch-webhooks`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            event_type: "security.shadow_breach",
            environment_id: body.environment_id || null,
            risk_level: "high",
            data: {
              breach_type: "honeytoken_triggered",
              agent_id: agent.id,
              agent_name: agent.name,
              tripped_tokens: trippedTokens,
              source_ip: req.headers.get("x-forwarded-for") || "unknown",
              timestamp: new Date().toISOString(),
            },
          }),
        });
      } catch (e) {
        console.error("Failed to dispatch shadow_breach webhook:", e);
      }

      // Immediately suspend the agent
      await supabase.from("agents").update({
        status: "suspended",
        trust_score: 0,
        trust_level: "restricted",
      }).eq("id", agent.id);

      // Return a deliberately vague error — do NOT reveal the tripwire mechanism
      return new Response(JSON.stringify({
        error: "unauthorized",
        message: "Request rejected by governance engine.",
      }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── 3. AUTHORIZE RESOURCE ──
    const authorizedResources: string[] = agent.authorized_resources || [];
    if (!authorizedResources.includes(body.resource_type)) {
      return new Response(JSON.stringify({
        error: "unauthorized_resource",
        message: `Agent '${agent.name}' is not authorized to modify ${body.resource_type} resources`,
      }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── 3b. AUTHORIZE ENVIRONMENT ──
    let environmentId: string | null = body.environment_id || null;
    let envCriticality: string | null = null;
    let envAutoApprove = false;
    if (environmentId) {
      const { data: env } = await supabase.from("environments").select("*").eq("id", environmentId).single();
      if (!env) {
        return new Response(JSON.stringify({ error: "invalid_environment", message: "Environment not found" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      envCriticality = env.criticality;
      envAutoApprove = env.auto_approve_enabled;
      var envGovernanceMode: string = env.governance_mode || "enforce";
      const authorizedEnvs: string[] = agent.authorized_environments || [];
      if (authorizedEnvs.length > 0 && !authorizedEnvs.includes(environmentId)) {
        return new Response(JSON.stringify({
          error: "unauthorized_environment",
          message: `Agent '${agent.name}' is not authorized for the ${env.display_name || env.name} environment`,
        }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // ── 4. BUDGET ENFORCEMENT ──
    const estimatedCostCents = estimateCost(body.resource_type, body.proposed_config);
    const currentCostCents = body.current_config ? estimateCost(body.resource_type, body.current_config) : 0;
    const costDiffCents = estimatedCostCents - currentCostCents;

    const dailyBudget = agent.daily_budget_cents || 0;
    const budgetUsed = agent.budget_used_today_cents || 0;
    if (dailyBudget > 0 && costDiffCents > 0 && (budgetUsed + costDiffCents) > dailyBudget) {
      // Over budget — still create the CR but force pending_review
      console.log(`Agent ${agent.name} over budget: used=${budgetUsed}, diff=${costDiffCents}, limit=${dailyBudget}`);
    }

    // ── 5. CREATE CHANGE REQUEST ──
    const { data: cr, error: crError } = await supabase.from("change_requests").insert({
      title: body.title,
      description: body.description || null,
      source: "agent",
      agent_name: agent.name,
      agent_id: agent.id,
      resource_type: body.resource_type,
      proposed_config: body.proposed_config,
      current_config: body.current_config || null,
      risk_level: "low",
      status: "pending_review",
      environment_id: environmentId,
      estimated_cost_cents: costDiffCents > 0 ? costDiffCents : null,
    }).select().single();

    if (crError || !cr) {
      throw new Error(crError?.message || "Failed to create change request");
    }

    // ── 6. EVALUATE POLICIES (with Policy Mesh inheritance) ──
    const { data: policies } = await supabase
      .from("policies")
      .select("*")
      .eq("status", "active");

    // Resolve inherited policies via parent environment chain
    let activePolicies = policies || [];
    if (environmentId) {
      const { data: allEnvs } = await supabase.from("environments").select("id, name, parent_environment_id, criticality");
      const envNodes = (allEnvs || []) as Array<{ id: string; parent_environment_id: string | null; criticality: string }>;

      // Walk ancestor chain: child → parent → grandparent
      const chain: string[] = [];
      let walkId: string | null = environmentId;
      const visited = new Set<string>();
      while (walkId && !visited.has(walkId)) {
        visited.add(walkId);
        chain.push(walkId);
        const node = envNodes.find(e => e.id === walkId);
        walkId = node?.parent_environment_id || null;
      }

      // Collect policies per tier with conflict resolution
      const safetyById = new Map<string, any>();
      const complianceById = new Map<string, any>();
      const cultureByName = new Map<string, any>();

      // Walk root → child so parents are added first
      for (const envId of [...chain].reverse()) {
        const envPolicies = (policies || []).filter((p: any) => {
          const envs = p.applicable_environments as string[] | null;
          return !envs || envs.length === 0 || envs.includes(envId);
        });
        for (const p of envPolicies) {
          if (p.tier === "safety") safetyById.set(p.id, p);
          else if (p.tier === "compliance") complianceById.set(p.id, p);
          else if (p.tier === "culture") cultureByName.set(p.name, p); // local overrides parent by name
        }
      }

      // For culture: re-walk child→parent so local wins
      for (const envId of chain) {
        const envPolicies = (policies || []).filter((p: any) => {
          return p.tier === "culture" && (!p.applicable_environments || p.applicable_environments.length === 0 || p.applicable_environments.includes(envId));
        });
        for (const p of envPolicies) {
          cultureByName.set(p.name, p);
        }
      }

      activePolicies = [...safetyById.values(), ...complianceById.values(), ...cultureByName.values()];
    }
    let evaluations: any[] = [];
    let aiDecision: any = null;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (LOVABLE_API_KEY && activePolicies.length > 0) {
      try {
      // Build diff context
      const diffContext = body.current_config
        ? `\nCurrent Configuration (before change): ${JSON.stringify(body.current_config)}\nThis is a MODIFICATION of an existing resource. Evaluate what is CHANGING.`
        : `\nThis is a NEW resource creation.`;

      // Build environment context
      const envContextStr = environmentId && envCriticality
        ? `\nEnvironment criticality: ${envCriticality}. ${envCriticality === "critical" ? "Apply strictest interpretation." : envCriticality === "high" ? "Apply strict interpretation." : envCriticality === "low" ? "Be lenient — sandbox." : "Standard."}`
        : "";

      // Build agent context
      const agentContextStr = `\nSubmitting Agent: "${agent.name}" (trust_level: ${agent.trust_level}, authorized_resources: [${(agent.authorized_resources || []).join(", ")}]).`;

      const evalPromises = activePolicies.map(async (policy: any) => {
          const rl = policy.rule_logic || {};
          const userMsg = `Policy: ${policy.name} - ${policy.description || "No description"}. Rule: ${rl.resource_type || "any"} ${rl.condition || ""} ${rl.operator || ""} ${rl.value || ""}. Proposed Change: ${body.title} - ${body.description || ""}. Resource Type: ${body.resource_type}. Proposed Configuration: ${JSON.stringify(body.proposed_config)}${diffContext}${envContextStr}${agentContextStr}`;

          try {
            const result = await callAI(LOVABLE_API_KEY, EVAL_SYSTEM, userMsg);
            return {
              policyId: policy.id,
              policyName: policy.name,
              tier: policy.tier,
              severity: policy.severity,
              result: result.result || "warning",
              reasoning: result.reasoning || "",
              remediation: result.remediation || null,
            };
          } catch {
            return {
              policyId: policy.id,
              policyName: policy.name,
              tier: policy.tier,
              severity: policy.severity,
              result: "warning",
              reasoning: "AI evaluation failed for this policy.",
              remediation: "Manual review recommended.",
            };
          }
        });

        evaluations = await Promise.all(evalPromises);

        const evalSummary = evaluations.map(
          (e: any) => `- ${e.policyName} (${e.tier}/${e.severity}): ${e.result} — ${e.reasoning}`
        ).join("\n");
        const envDecisionNote = envCriticality ? `\nEnvironment criticality: ${envCriticality}` : "";
        const agentDecisionNote = `\nAgent: ${agent.name} (trust: ${agent.trust_level})`;
        const diffDecisionNote = body.current_config ? `\nThis is a MODIFICATION (diff-based), not a new resource.` : "";
        const decisionMsg = `Change Request: ${body.title}\nResource Type: ${body.resource_type}${envDecisionNote}${agentDecisionNote}${diffDecisionNote}\n\nPolicy Evaluation Results:\n${evalSummary}`;

        try {
          aiDecision = await callAI(LOVABLE_API_KEY, DECISION_SYSTEM, decisionMsg);
        } catch {
          // Fallback
        }
      } catch (e) {
        console.error("AI evaluation failed:", e);
      }
    }

    // Static fallback if AI didn't work
    if (!aiDecision) {
      const hasCritFail = evaluations.some((e: any) => e.result === "fail" && e.severity === "critical");
      const hasHighFail = evaluations.some((e: any) => e.result === "fail" && e.severity === "high");
      const hasAnyFail = evaluations.some((e: any) => e.result === "fail");
      aiDecision = {
        risk_level: hasCritFail || hasHighFail ? "high" : hasAnyFail ? "medium" : "low",
        decision: hasCritFail ? "block" : hasAnyFail ? "flag_for_review" : "auto_approve",
        reasoning: "Decision based on static policy evaluation.",
      };
    }

    // ── 6. APPLY TRUST LEVEL ADJUSTMENTS ──
    let riskLevel: "low" | "medium" | "high" = aiDecision.risk_level;
    if (agent.trust_level === "new" && riskLevel === "low") riskLevel = "medium";
    if (agent.trust_level === "restricted") riskLevel = "high";

    // ── 6b. APPLY ENVIRONMENT CRITICALITY ADJUSTMENTS ──
    if (envCriticality) {
      const levels: ("low" | "medium" | "high")[] = ["low", "medium", "high"];
      const idx = levels.indexOf(riskLevel);
      if (envCriticality === "critical" || envCriticality === "high") {
        riskLevel = levels[Math.min(idx + 1, 2)];
      } else if (envCriticality === "low") {
        riskLevel = levels[Math.max(idx - 1, 0)];
      }
    }

    // ── 7. AUTO-ROUTE (with budget enforcement) ──
    const hasCriticalFail = evaluations.some((e: any) => e.result === "fail" && e.severity === "critical");
    const isOverBudget = dailyBudget > 0 && costDiffCents > 0 && (budgetUsed + costDiffCents) > dailyBudget;
    let status: "auto_approved" | "pending_review" | "blocked";
    // Track what status WOULD have been before shadow mode override
    let shadowOriginalStatus: string | null = null;

    if (hasCriticalFail) {
      status = "blocked";
    } else if (isOverBudget) {
      status = "pending_review";
    } else if (riskLevel === "low" && agent.trust_level === "trusted" && envAutoApprove) {
      status = "auto_approved";
    } else if (riskLevel === "low" && agent.trust_level === "trusted") {
      status = "auto_approved";
    } else if (riskLevel === "medium" || riskLevel === "high") {
      status = "pending_review";
    } else {
      status = "pending_review";
    }

    // ── 7a. SHADOW MODE OVERRIDE ──
    // In shadow mode, evaluate everything normally but always return approved
    const isShadowMode = typeof envGovernanceMode !== "undefined" && envGovernanceMode === "shadow";
    if (isShadowMode && status !== "auto_approved") {
      shadowOriginalStatus = status; // Record what WOULD have happened
      status = "auto_approved";
    }

    await supabase.from("change_requests")
      .update({
        status,
        risk_level: riskLevel,
        shadow_mode: isShadowMode,
        shadow_original_status: shadowOriginalStatus,
      } as any)
      .eq("id", cr.id);

    // ── 7b. MATCH APPROVAL CHAIN ──
    if (status === "pending_review") {
      try {
        const { data: chains } = await supabase
          .from("approval_chains")
          .select("*")
          .eq("active", true)
          .order("created_at", { ascending: true });

        if (chains && chains.length > 0) {
          const riskOrder: Record<string, number> = { low: 0, medium: 1, high: 2 };
          const matchedChain = chains.find((c: any) => {
            const envMatch = !c.environment_id || c.environment_id === environmentId;
            const riskMatch = riskOrder[riskLevel] >= riskOrder[c.risk_level_trigger];
            return envMatch && riskMatch;
          });

          if (matchedChain) {
            const steps = (matchedChain.steps as any[]) || [];
            await supabase.from("change_requests").update({
              approval_chain_id: matchedChain.id,
              current_approval_step: steps.length > 0 ? 1 : null,
              approval_status: steps.map((s: any) => ({ step: s.step, status: "pending" })),
            } as any).eq("id", cr.id);
          }
        }
      } catch (e) {
        console.error("Approval chain matching failed:", e);
      }
    }

    // ── 8. SAVE POLICY EVALUATIONS ──
    if (evaluations.length > 0) {
      const evalInserts = evaluations.map((e: any) => ({
        change_request_id: cr.id,
        policy_id: e.policyId,
        result: e.result,
        reasoning: e.reasoning + (e.remediation ? ` Remediation: ${e.remediation}` : ""),
      }));
      await supabase.from("policy_evaluations").insert(evalInserts);
    }

    // ── 9. CREATE REASONING LEDGER WITH SIGNED INTENT ──
    const passCount = evaluations.filter((e: any) => e.result === "pass").length;
    const failCount = evaluations.filter((e: any) => e.result === "fail").length;

    // Build intent payload for cryptographic signing
    const intentPayload = {
      trigger_source: body.intent?.trigger_source || `API submission by ${agent.name}`,
      objective: body.intent?.objective || body.description || body.title,
      action: body.intent?.action || `Modify ${body.resource_type}: ${body.title}`,
      model_version: body.intent?.model_version || "direct-api",
      timestamp: new Date().toISOString(),
      agent_id: agent.id,
      change_request_id: cr.id,
    };

    // Sign the intent
    let intentHash: string | null = null;
    let intentSignature: string | null = null;
    try {
      const signed = await signIntent(intentPayload, agent.api_key_hash || agent.id);
      intentHash = signed.hash;
      intentSignature = signed.signature;
    } catch (e) {
      console.error("Intent signing failed:", e);
    }

    // ── Proof of Intent: compute context window hash & chain ──
    const PII_FIELDS = ["email", "ssn", "phone", "address", "name", "patient", "dob", "date_of_birth", "credit_card", "password"];
    const redactionManifest: string[] = [];

    function scanForPII(obj: unknown, path = ""): void {
      if (!obj || typeof obj !== "object") return;
      for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
        const fullPath = path ? `${path}.${key}` : key;
        if (PII_FIELDS.some(f => key.toLowerCase().includes(f))) {
          redactionManifest.push(fullPath);
        }
        if (val && typeof val === "object") scanForPII(val, fullPath);
      }
    }
    scanForPII(body.proposed_config);
    scanForPII(body.current_config);

    // Hash the full context window (configs + intent + evaluations) without PII
    const contextWindow = JSON.stringify({
      proposed_config: body.proposed_config,
      current_config: body.current_config || null,
      intent: intentPayload,
      evaluations: evaluations.map((e: any) => ({ policy: e.policy_name, result: e.result })),
      redacted_fields: redactionManifest,
    });
    const contextWindowHash = await hashKey(contextWindow);

    // Fetch previous block hash for tamper-evident chain
    const { data: prevBlock } = await supabase
      .from("reasoning_ledger")
      .select("intent_hash, context_window_hash")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    const previousBlockHash = prevBlock
      ? await hashKey(`${prevBlock.intent_hash || ""}:${prevBlock.context_window_hash || ""}`)
      : null;

    await supabase.from("reasoning_ledger").insert({
      change_request_id: cr.id,
      intent_summary: body.description || body.title,
      agent_plan: `${agent.name} requested: ${body.title}`,
      policies_evaluated: evaluations.length,
      policies_passed: passCount,
      policies_failed: failCount,
      final_decision: status === "blocked" ? "rejected" : status === "auto_approved" ? "approved" : "escalated",
      decision_reasoning: aiDecision.reasoning,
      execution_status: status === "auto_approved" ? "pending" : "pending",
      intent_payload: intentPayload,
      intent_hash: intentHash,
      intent_signature: intentSignature,
      signing_agent_id: agent.id,
      context_window_hash: `sha256:${contextWindowHash}`,
      previous_block_hash: previousBlockHash ? `sha256:${previousBlockHash}` : null,
      redaction_manifest: redactionManifest,
    } as any);

    // ── 10. UPDATE AGENT STATS, TRUST SCORE & BUDGET ──
    const updates: Record<string, any> = {
      total_requests: agent.total_requests + 1,
      last_active_at: new Date().toISOString(),
    };
    if (status === "auto_approved") updates.total_approved = agent.total_approved + 1;
    if (status === "blocked") {
      updates.total_blocked = agent.total_blocked + 1;
      updates.total_violations = agent.total_violations + failCount;
    }
    if (status === "pending_review" && failCount > 0) {
      updates.total_violations = agent.total_violations + failCount;
    }
    // Track budget usage
    if (costDiffCents > 0 && (status === "auto_approved" || status === "pending_review")) {
      updates.budget_used_today_cents = budgetUsed + costDiffCents;
    }

    await supabase.from("agents").update(updates).eq("id", agent.id);

    // ── 10b. CALCULATE TRUST SCORE EVENTS ──
    const trustEvents: { delta: number; reason: string; timestamp: string }[] = [];
    const now = new Date().toISOString();

    if (status === "auto_approved" && failCount === 0) {
      trustEvents.push({ delta: 1, reason: "Auto-approved change (no violations)", timestamp: now });
    } else if (status === "auto_approved" || status === "pending_review") {
      if (failCount === 0) {
        trustEvents.push({ delta: 2, reason: `Change request approved: ${body.title}`, timestamp: now });
      }
    }
    if (status === "blocked") {
      trustEvents.push({ delta: -5, reason: `Blocked request: ${body.title}`, timestamp: now });
    }

    for (const ev of evaluations) {
      if (ev.result === "warning") {
        trustEvents.push({ delta: -1, reason: `Policy warning: ${ev.policyName}`, timestamp: now });
      } else if (ev.result === "fail" && ev.severity === "critical") {
        trustEvents.push({ delta: -10, reason: `Critical policy failure: ${ev.policyName}`, timestamp: now });
      } else if (ev.result === "fail") {
        trustEvents.push({ delta: -3, reason: `Policy failure: ${ev.policyName}`, timestamp: now });
      }
    }

    if (trustEvents.length > 0) {
      try {
        await fetch(`${supabaseUrl}/functions/v1/update-trust-score`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ agent_id: agent.id, events: trustEvents }),
        });
      } catch (e) {
        console.error("Trust score update failed:", e);
      }
    }

    // ── 11. DISPATCH WEBHOOKS ──
    const statusEventMap: Record<string, string> = {
      auto_approved: "change_request.auto_approved",
      pending_review: "change_request.pending_review",
      blocked: "change_request.blocked",
    };
    const webhookEventType = statusEventMap[status];
    if (webhookEventType) {
      try {
        await fetch(`${supabaseUrl}/functions/v1/dispatch-webhooks`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            event_type: webhookEventType,
            environment_id: environmentId,
            risk_level: riskLevel,
            data: {
              change_request_id: cr.id,
              title: body.title,
              agent_name: agent.name,
              resource_type: body.resource_type,
              status,
              risk_level: riskLevel,
              policies_evaluated: evaluations.length,
              policies_failed: failCount,
            },
          }),
        });
      } catch (e) {
        console.error("Webhook dispatch failed:", e);
      }
    }

    if (failCount > 0) {
      try {
        await fetch(`${supabaseUrl}/functions/v1/dispatch-webhooks`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            event_type: "policy.violation_detected",
            environment_id: environmentId,
            risk_level: riskLevel,
            data: {
              change_request_id: cr.id,
              title: body.title,
              violations: evaluations.filter((e: any) => e.result === "fail").map((e: any) => ({
                policy: e.policyName,
                severity: e.severity,
              })),
            },
          }),
        });
      } catch (e) {
        console.error("Webhook dispatch failed:", e);
      }
    }

    // ── 12. RETURN RESPONSE ──
    const violations = evaluations
      .filter((e: any) => e.result === "fail" || e.result === "warning")
      .map((e: any) => ({
        policy: e.policyName,
        result: e.result,
        reasoning: e.reasoning,
        remediation: e.remediation,
      }));

    // Build plain-English violation details for MCP/LLM consumption
    let policyViolationDetails: string | null = null;
    if (status === "blocked" && violations.length > 0) {
      const failedViolations = violations.filter((v: any) => v.result === "fail");
      policyViolationDetails = failedViolations
        .map((v: any, i: number) => {
          const lines = [`${i + 1}. Policy "${v.policy}" FAILED.`];
          if (v.reasoning) lines.push(`   Why: ${v.reasoning}`);
          if (v.remediation) lines.push(`   Fix: ${v.remediation}`);
          return lines.join("\n");
        })
        .join("\n\n");

      if (isOverBudget) {
        policyViolationDetails += `\n\n${failedViolations.length + 1}. BUDGET EXCEEDED. This change adds $${(costDiffCents / 100).toFixed(2)}/month but the agent's daily budget only has $${(Math.max(0, dailyBudget - budgetUsed) / 100).toFixed(2)} remaining. Reduce resource size or request a budget increase.`;
      }
    }

    return new Response(JSON.stringify({
      change_request_id: cr.id,
      status,
      risk_level: riskLevel,
      policies_evaluated: evaluations.length,
      policies_passed: passCount,
      policies_failed: failCount,
      reasoning_summary: aiDecision.reasoning,
      violations,
      ...(policyViolationDetails ? { policy_violation_details: policyViolationDetails } : {}),
      shadow_mode: isShadowMode,
      ...(shadowOriginalStatus ? { shadow_original_status: shadowOriginalStatus } : {}),
      cost: {
        estimated_monthly_cents: estimatedCostCents,
        cost_diff_cents: costDiffCents,
        over_budget: isOverBudget,
        budget_remaining_cents: dailyBudget > 0 ? Math.max(0, dailyBudget - budgetUsed - costDiffCents) : null,
      },
      intent: {
        signed: !!intentHash,
        hash: intentHash,
      },
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("submit-change error:", e);
    return new Response(JSON.stringify({ error: "internal_error", message: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
