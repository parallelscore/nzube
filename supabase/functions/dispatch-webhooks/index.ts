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

async function hmacSign(secret: string, payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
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
    const body = await req.json();
    const { event_type, data, environment_id, risk_level } = body;

    if (!event_type) {
      return new Response(JSON.stringify({ error: "event_type required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Find matching active webhook endpoints
    const { data: endpoints } = await supabase
      .from("webhook_endpoints")
      .select("*")
      .eq("active", true)
      .contains("events", [event_type]);

    if (!endpoints || endpoints.length === 0) {
      return new Response(JSON.stringify({ dispatched: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Filter by environment and risk level
    const matched = endpoints.filter((ep: any) => {
      if (ep.environment_filter && ep.environment_filter.length > 0 && environment_id) {
        if (!ep.environment_filter.includes(environment_id)) return false;
      }
      if (ep.risk_level_filter && ep.risk_level_filter.length > 0 && risk_level) {
        if (!ep.risk_level_filter.includes(risk_level)) return false;
      }
      return true;
    });

    const deliveryId = crypto.randomUUID();
    const eventPayload = {
      event_id: crypto.randomUUID(),
      event_type,
      timestamp: new Date().toISOString(),
      environment: environment_id || null,
      data: data || {},
      metadata: {
        intentos_instance: supabaseUrl.replace("https://", "").replace(".supabase.co", ".lovable.app"),
        api_version: "v1",
      },
    };

    const payloadStr = JSON.stringify(eventPayload);
    const results: any[] = [];

    for (const ep of matched) {
      const startMs = Date.now();
      let responseStatus: number | null = null;
      let responseBody: string | null = null;
      let success = false;

      try {
        const signature = await hmacSign(ep.secret, payloadStr);

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);

        const resp = await fetch(ep.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-IntentOS-Event": event_type,
            "X-IntentOS-Signature": `sha256=${signature}`,
            "X-IntentOS-Delivery-ID": deliveryId,
          },
          body: payloadStr,
          signal: controller.signal,
        });

        clearTimeout(timeout);
        responseStatus = resp.status;
        responseBody = await resp.text();
        success = resp.status >= 200 && resp.status < 300;
      } catch (e) {
        responseBody = e instanceof Error ? e.message : "Request failed";
        success = false;
      }

      const durationMs = Date.now() - startMs;

      // Log delivery
      await supabase.from("webhook_deliveries").insert({
        webhook_endpoint_id: ep.id,
        event_type,
        payload: eventPayload,
        response_status: responseStatus,
        response_body: responseBody?.slice(0, 2000) || null,
        success,
        duration_ms: durationMs,
      });

      // Update endpoint stats
      if (success) {
        await supabase.from("webhook_endpoints").update({
          last_triggered_at: new Date().toISOString(),
          failure_count: 0,
        }).eq("id", ep.id);
      } else {
        const newFailureCount = (ep.failure_count || 0) + 1;
        const updates: any = { failure_count: newFailureCount };

        if (newFailureCount >= 5) {
          updates.active = false;
          await supabase.from("audit_log").insert({
            action: "agent_suspended",
            actor_id: "system",
            actor_type: "system",
            resource_type: "webhook_endpoint",
            resource_id: ep.id,
            details: { reason: `Deactivated after ${newFailureCount} consecutive failures`, endpoint_name: ep.name },
          });
        }

        await supabase.from("webhook_endpoints").update(updates).eq("id", ep.id);
      }

      results.push({ endpoint_id: ep.id, success, status: responseStatus, duration_ms: durationMs });
    }

    return new Response(JSON.stringify({ dispatched: results.length, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("dispatch-webhooks error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
