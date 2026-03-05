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

interface ScoreEvent {
  delta: number;
  reason: string;
  timestamp: string;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Only allow service role calls (internal use only)
  const authHeader = req.headers.get("Authorization");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (!authHeader?.startsWith("Bearer ") || authHeader.replace("Bearer ", "") !== serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    const { agent_id, events } = await req.json() as { agent_id: string; events: ScoreEvent[] };

    if (!agent_id || !events?.length) {
      return new Response(JSON.stringify({ error: "agent_id and events required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: agent, error: agentErr } = await supabase
      .from("agents")
      .select("*")
      .eq("id", agent_id)
      .single();

    if (agentErr || !agent) {
      return new Response(JSON.stringify({ error: "agent_not_found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const currentScore: number = agent.trust_score ?? 50;
    const history: any[] = agent.trust_score_history || [];
    const autoTrust: boolean = agent.auto_trust_enabled ?? true;
    const oldTrustLevel: string = agent.trust_level;

    // Calculate new score
    let newScore = currentScore;
    for (const ev of events) {
      newScore = Math.max(0, Math.min(100, newScore + ev.delta));
      history.push({ score: newScore, timestamp: ev.timestamp, reason: ev.reason, delta: ev.delta });
    }

    // Keep only last 100 history entries
    const trimmedHistory = history.slice(-100);

    // Determine new trust level based on score thresholds
    let newTrustLevel = oldTrustLevel;
    if (autoTrust) {
      if (newScore >= 80) newTrustLevel = "trusted";
      else if (newScore >= 40) newTrustLevel = "new";
      else newTrustLevel = "restricted";
    }

    // Check for 7-day violation-free bonus
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const recentNegative = trimmedHistory.filter(
      (h: any) => h.timestamp > sevenDaysAgo && h.delta < 0
    );
    if (recentNegative.length === 0 && trimmedHistory.length > 0) {
      const lastBonus = trimmedHistory.filter((h: any) => h.reason === "7-day violation-free bonus");
      const lastBonusTime = lastBonus.length > 0 ? lastBonus[lastBonus.length - 1].timestamp : null;
      if (!lastBonusTime || lastBonusTime < sevenDaysAgo) {
        newScore = Math.min(100, newScore + 5);
        trimmedHistory.push({
          score: newScore,
          timestamp: new Date().toISOString(),
          reason: "7-day violation-free bonus",
          delta: 5,
        });
      }
    }

    // Update agent
    await supabase.from("agents").update({
      trust_score: newScore,
      trust_score_history: trimmedHistory,
      trust_level: newTrustLevel,
    } as any).eq("id", agent_id);

    // If trust level changed, log audit event and handle pending requests
    let trustLevelChanged = false;
    let escalatedCount = 0;
    if (newTrustLevel !== oldTrustLevel) {
      trustLevelChanged = true;

      await supabase.from("audit_log").insert({
        actor_type: "system",
        actor_id: "trust-scoring-engine",
        action: "agent_trust_changed",
        resource_type: "agent",
        resource_id: agent_id,
        details: { name: agent.name, from: oldTrustLevel, to: newTrustLevel, score: newScore, auto: true },
        previous_state: { trust_level: oldTrustLevel, trust_score: currentScore },
        new_state: { trust_level: newTrustLevel, trust_score: newScore },
      } as any);

      if (newTrustLevel === "restricted") {
        const { data: pendingCRs } = await supabase
          .from("change_requests")
          .select("id")
          .eq("agent_name", agent.name)
          .eq("status", "pending_review");

        if (pendingCRs && pendingCRs.length > 0) {
          escalatedCount = pendingCRs.length;
          const ids = pendingCRs.map((cr: any) => cr.id);
          await supabase.from("change_requests")
            .update({ risk_level: "high" } as any)
            .in("id", ids);
        }
      }
    }

    return new Response(JSON.stringify({
      previous_score: currentScore,
      new_score: newScore,
      previous_trust_level: oldTrustLevel,
      new_trust_level: newTrustLevel,
      trust_level_changed: trustLevelChanged,
      escalated_requests: escalatedCount,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("update-trust-score error:", e);
    return new Response(JSON.stringify({ error: "internal_error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
