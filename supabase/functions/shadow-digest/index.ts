import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Validate auth
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const token = authHeader.replace("Bearer ", "");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: claims, error: claimsErr } = await userClient.auth.getUser(token);
  if (claimsErr || !claims?.user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const userId = claims.user.id;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const triggerType = body.trigger_type || "manual";

    // Period: last 24 hours
    const periodEnd = new Date();
    const periodStart = new Date(periodEnd.getTime() - 24 * 60 * 60 * 1000);

    // Query shadow mode change requests from last 24h
    const { data: shadowCRs } = await supabase
      .from("change_requests")
      .select("*, agents(name)")
      .eq("shadow_mode", true)
      .not("shadow_original_status", "is", null)
      .gte("created_at", periodStart.toISOString())
      .lte("created_at", periodEnd.toISOString())
      .order("created_at", { ascending: false });

    const violations = shadowCRs || [];
    const wouldHaveBlocked = violations.filter((cr: any) => cr.shadow_original_status === "blocked");
    const wouldHaveReviewed = violations.filter((cr: any) => cr.shadow_original_status === "pending_review");

    // Get environment breakdown
    const envBreakdown: Record<string, { blocked: number; reviewed: number }> = {};
    for (const cr of violations) {
      const envId = cr.environment_id || "unknown";
      if (!envBreakdown[envId]) envBreakdown[envId] = { blocked: 0, reviewed: 0 };
      if (cr.shadow_original_status === "blocked") envBreakdown[envId].blocked++;
      else if (cr.shadow_original_status === "pending_review") envBreakdown[envId].reviewed++;
    }

    // Get environment names
    const envIds = Object.keys(envBreakdown).filter(id => id !== "unknown");
    let envNames: Record<string, string> = {};
    if (envIds.length > 0) {
      const { data: envs } = await supabase
        .from("environments")
        .select("id, name, display_name")
        .in("id", envIds);
      if (envs) {
        envs.forEach((e: any) => {
          envNames[e.id] = e.display_name || e.name;
        });
      }
    }

    // Risk level breakdown
    const riskBreakdown = { low: 0, medium: 0, high: 0 };
    violations.forEach((cr: any) => {
      if (cr.risk_level in riskBreakdown) riskBreakdown[cr.risk_level as keyof typeof riskBreakdown]++;
    });

    // Top agents involved
    const agentCounts: Record<string, number> = {};
    violations.forEach((cr: any) => {
      const name = cr.agents?.name || cr.agent_name || "Unknown";
      agentCounts[name] = (agentCounts[name] || 0) + 1;
    });

    // Build violation details
    const violationDetails = violations.slice(0, 20).map((cr: any) => ({
      id: cr.id,
      title: cr.title,
      agent: cr.agents?.name || cr.agent_name || "Manual",
      risk_level: cr.risk_level,
      shadow_original_status: cr.shadow_original_status,
      resource_type: cr.resource_type,
      environment_id: cr.environment_id,
      created_at: cr.created_at,
    }));

    const summary = {
      total_shadow_violations: violations.length,
      would_have_blocked: wouldHaveBlocked.length,
      would_have_reviewed: wouldHaveReviewed.length,
      risk_breakdown: riskBreakdown,
      environment_breakdown: Object.entries(envBreakdown).map(([id, counts]) => ({
        environment_id: id,
        environment_name: envNames[id] || "Unknown",
        ...counts,
      })),
      top_agents: Object.entries(agentCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([name, count]) => ({ name, count })),
      violations: violationDetails,
    };

    // Get active recipient count
    const { count: recipientCount } = await supabase
      .from("digest_recipients")
      .select("*", { count: "exact", head: true })
      .eq("active", true);

    // Store the digest
    const { data: digest, error: insertErr } = await supabase
      .from("shadow_digests")
      .insert({
        generated_by: userId,
        period_start: periodStart.toISOString(),
        period_end: periodEnd.toISOString(),
        summary,
        total_shadow_violations: violations.length,
        total_would_have_blocked: wouldHaveBlocked.length,
        recipient_count: recipientCount || 0,
        trigger_type: triggerType,
      })
      .select()
      .single();

    if (insertErr) throw insertErr;

    // Log audit event
    await supabase.from("audit_log").insert({
      action: "report_exported",
      actor_id: userId,
      actor_type: "user",
      resource_type: "shadow_digest",
      resource_id: digest.id,
      details: {
        trigger_type: triggerType,
        total_violations: violations.length,
        would_have_blocked: wouldHaveBlocked.length,
      },
    });

    return new Response(JSON.stringify({ success: true, digest }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("shadow-digest error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
