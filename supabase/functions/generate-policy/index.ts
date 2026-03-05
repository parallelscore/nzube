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

const SYSTEM_PROMPT = `You are a cloud infrastructure policy engine. The user will describe a governance policy in plain language. Parse it into a structured JSON policy object.

Respond with ONLY valid JSON, no markdown backticks, no preamble. Use this exact schema:
{
  "name": "Short policy name (5-8 words max)",
  "description": "The user's original description, cleaned up for clarity",
  "tier": "safety" or "compliance",
  "severity": "critical" or "high" or "medium" or "low",
  "tags": ["relevant", "tags", "like", "SOC2", "AWS", "S3"],
  "rule_logic": {
    "resource_type": "one of: ec2_instance, s3_bucket, rds_instance, security_group, iam_role, vpc, lambda_function, ecs_service, load_balancer, general",
    "condition": "one of: must_have_tag, must_not_be_public, must_be_encrypted, must_be_in_region, must_have_backup, max_instance_size, must_have_mfa, must_have_logging, must_have_timeout, no_hardcoded_credentials, custom",
    "operator": "one of: equals, not_equals, contains, greater_than, less_than",
    "value": "the specific value or threshold"
  },
  "reasoning": "A 1-2 sentence explanation of why you classified it this way"
}

Classification rules:
- If the policy prevents data exposure, unauthorized access, or system destruction → tier: safety
- If the policy enforces regulatory requirements (SOC2, HIPAA, GDPR, PCI) → tier: compliance
- If the policy prevents data loss or security breaches → severity: critical
- If the policy enforces best practices that could lead to incidents → severity: high
- If the policy enforces organizational standards → severity: medium
- If the policy is a recommendation or nice-to-have → severity: low`;

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Authenticate caller via JWT
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const token = authHeader.replace("Bearer ", "");
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
  if (claimsError || !claimsData?.claims) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { prompt } = await req.json();
    if (!prompt || typeof prompt !== "string") {
      return new Response(JSON.stringify({ error: "prompt is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content || "";

    let parsed;
    try {
      const cleaned = rawText.replace(/```json?\s*/g, "").replace(/```/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      return new Response(JSON.stringify({ error: "parse_failed", raw: rawText }), {
        status: 422,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ policy: parsed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-policy error:", e);
    const msg = e instanceof Error && e.name === "AbortError"
      ? "Request timed out. Please try again."
      : "AI generation failed. Please try the manual policy creator.";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
