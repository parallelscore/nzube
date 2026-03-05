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

// Strip HTML tags and control characters from input
function sanitize(input: string): string {
  return input
    .replace(/<[^>]*>/g, "") // strip HTML tags
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "") // strip control chars
    .trim();
}

// Validate that input contains only safe characters (letters, numbers, common punctuation)
function isSafeText(input: string): boolean {
  return /^[\p{L}\p{N}\p{P}\p{Z}\p{S}]+$/u.test(input);
}

serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { full_name, work_email, company, role, agent_count } = await req.json();

    if (!full_name || !work_email || !company || !role || !agent_count) {
      return new Response(JSON.stringify({ error: "All fields are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(work_email)) {
      return new Response(JSON.stringify({ error: "Invalid email" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cleanName = sanitize(full_name).slice(0, 100);
    const cleanEmail = sanitize(work_email).toLowerCase().slice(0, 255);
    const cleanCompany = sanitize(company).slice(0, 100);
    const cleanRole = sanitize(role).slice(0, 50);
    const cleanAgentCount = sanitize(agent_count).slice(0, 10);

    if (!isSafeText(cleanName) || !isSafeText(cleanCompany)) {
      return new Response(JSON.stringify({ error: "Invalid characters in input" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await supabase
      .from("waitlist")
      .select("*", { count: "exact", head: true })
      .eq("work_email", cleanEmail)
      .gte("created_at", oneHourAgo);

    if ((count ?? 0) > 0) {
      return new Response(JSON.stringify({ error: "You've already submitted a request. We'll be in touch!" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { count: totalRecent } = await supabase
      .from("waitlist")
      .select("*", { count: "exact", head: true })
      .gte("created_at", oneHourAgo);

    if ((totalRecent ?? 0) > 50) {
      return new Response(JSON.stringify({ error: "Too many requests. Please try again later." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error } = await supabase.from("waitlist").insert({
      full_name: cleanName,
      work_email: cleanEmail,
      company: cleanCompany,
      role: cleanRole,
      agent_count: cleanAgentCount,
    });

    if (error) {
      return new Response(JSON.stringify({ error: "Failed to submit" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
