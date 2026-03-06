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

async function authenticateCaller(req: Request): Promise<{ authenticated: boolean; userId?: string }> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { authenticated: false };
  }

  const token = authHeader.replace("Bearer ", "");

  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (token === serviceRoleKey) {
    return { authenticated: true, userId: "service_role" };
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims) {
    return { authenticated: false };
  }

  return { authenticated: true, userId: data.claims.sub as string };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const auth = await authenticateCaller(req);
  if (!auth.authenticated) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { policies, change, environment, agent } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Build diff context if current_config is provided
    const diffContext = change.current_config
      ? `\nCurrent Configuration (before change): ${JSON.stringify(change.current_config)}\nThis is a MODIFICATION of an existing resource. Evaluate what is CHANGING, not just the final state.`
      : `\nThis is a NEW resource creation. No prior state exists.`;

    // Build environment context
    const envContext = environment
      ? `\nEnvironment: ${environment.name} (criticality: ${environment.criticality}). ${environment.criticality === "critical" ? "Apply strictest interpretation." : environment.criticality === "high" ? "Apply strict interpretation." : environment.criticality === "low" ? "Be lenient — sandbox environment." : "Apply standard interpretation."}`
      : "";

    // Build agent context
    const agentContext = agent
      ? `\nSubmitting Agent: "${agent.name}" (trust_level: ${agent.trust_level}, authorized_resources: [${(agent.authorized_resources || []).join(", ")}]). Consider whether this agent is operating within its expected scope.`
      : "";

    const evalPromises = policies.map(async (policy: any) => {
      const rl = policy.rule_logic || {};
      const userMsg = `Policy: ${policy.name} - ${policy.description || "No description"}. Rule: ${rl.resource_type || "any"} ${rl.condition || ""} ${rl.operator || ""} ${rl.value || ""}. Proposed Change: ${change.title} - ${change.description || ""}. Resource Type: ${change.resource_type}. Proposed Configuration: ${JSON.stringify(change.proposed_config)}${diffContext}${envContext}${agentContext}`;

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
      } catch (e) {
        console.error(`Eval failed for policy ${policy.name}:`, e);
        return {
          policyId: policy.id,
          policyName: policy.name,
          tier: policy.tier,
          severity: policy.severity,
          result: "warning",
          reasoning: "AI evaluation failed for this policy. Manual review recommended.",
          remediation: "Check this policy manually.",
        };
      }
    });

    const evaluations = await Promise.all(evalPromises);

    const evalSummary = evaluations.map(
      (e: any) => `- ${e.policyName} (${e.tier}/${e.severity}): ${e.result} — ${e.reasoning}`
    ).join("\n");

    const envDecisionContext = environment
      ? `\nEnvironment: ${environment.name} (criticality: ${environment.criticality})`
      : "";
    const agentDecisionContext = agent
      ? `\nAgent: ${agent.name} (trust: ${agent.trust_level}, authorized_resources: [${(agent.authorized_resources || []).join(", ")}])`
      : "";
    const diffDecisionContext = change.current_config
      ? `\nNote: This is a MODIFICATION of an existing resource, not a new creation.`
      : "";

    const decisionMsg = `Change Request: ${change.title}\nResource Type: ${change.resource_type}${envDecisionContext}${agentDecisionContext}${diffDecisionContext}\n\nPolicy Evaluation Results:\n${evalSummary}`;

    let finalDecision;
    try {
      finalDecision = await callAI(LOVABLE_API_KEY, DECISION_SYSTEM, decisionMsg);
    } catch (e) {
      console.error("Decision AI failed:", e);
      const hasCritFail = evaluations.some((ev: any) => ev.result === "fail" && ev.severity === "critical");
      const hasHighFail = evaluations.some((ev: any) => ev.result === "fail" && ev.severity === "high");
      const hasAnyFail = evaluations.some((ev: any) => ev.result === "fail");
      finalDecision = {
        risk_level: hasCritFail || hasHighFail ? "high" : hasAnyFail ? "medium" : "low",
        decision: hasCritFail ? "block" : hasAnyFail ? "flag_for_review" : "auto_approve",
        reasoning: "AI decision engine unavailable. Decision based on static rules.",
        key_concerns: [],
      };
    }

    return new Response(JSON.stringify({ evaluations, decision: finalDecision }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("evaluate-policies error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
