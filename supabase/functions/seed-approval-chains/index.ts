import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // Create teams
    const teams = [
      { name: "Platform Engineering", description: "Core infrastructure and platform team responsible for cloud resources" },
      { name: "Security", description: "Security operations and compliance review team" },
      { name: "FinOps", description: "Financial operations team managing cloud cost governance" },
    ];

    const { data: insertedTeams, error: teamErr } = await supabase.from("teams").insert(teams).select();
    if (teamErr) throw teamErr;

    const platformTeam = insertedTeams!.find((t: any) => t.name === "Platform Engineering");
    const securityTeam = insertedTeams!.find((t: any) => t.name === "Security");

    // Get production and staging environments
    const { data: envs } = await supabase.from("environments").select("*");
    const prodEnv = envs?.find((e: any) => e.name === "production");
    const stagingEnv = envs?.find((e: any) => e.name === "staging");

    // Create approval chains
    const chains = [
      {
        name: "Production Changes",
        description: "Multi-step approval required for all high-risk production changes",
        environment_id: prodEnv?.id || null,
        risk_level_trigger: "high",
        require_all_steps: true,
        steps: [
          { step: 1, type: "team_lead", team_id: platformTeam?.id, required: true },
          { step: 2, type: "security_reviewer", required: true },
        ],
      },
      {
        name: "Staging Changes",
        description: "Team lead approval for high-risk staging changes",
        environment_id: stagingEnv?.id || null,
        risk_level_trigger: "high",
        require_all_steps: false,
        steps: [
          { step: 1, type: "team_lead", team_id: platformTeam?.id, required: true },
        ],
      },
    ];

    const { error: chainErr } = await supabase.from("approval_chains").insert(chains);
    if (chainErr) throw chainErr;

    return new Response(JSON.stringify({ success: true, teams: insertedTeams?.length, chains: chains.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
