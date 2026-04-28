import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ADMIN_EMAIL = "cumeadi@gmail.com";
const SITE_URL = "https://nzube.xyz";
const allowedOrigins = new Set([
  "https://nzube.xyz",
  "https://www.nzube.xyz",
  "https://intentos.lovable.app",
]);

function corsHeaders(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  const allowOrigin = allowedOrigins.has(origin) ? origin : SITE_URL;
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Vary": "Origin",
  };
}

function json(req: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json" },
  });
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(req) });
  }

  if (req.method !== "POST") {
    return json(req, { error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return json(req, { error: "Backend credentials are not configured" }, 500);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: userList, error: listError } = await admin.auth.admin.listUsers();
  if (listError) {
    return json(req, { error: listError.message }, 500);
  }

  const existingUser = userList.users.find((user) => user.email?.toLowerCase() === ADMIN_EMAIL);
  let userId = existingUser?.id;
  let invited = false;

  if (!userId) {
    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(ADMIN_EMAIL, {
      redirectTo: `${SITE_URL}/auth`,
      data: {
        display_name: "Nzube Admin",
        title: "Internal Administrator",
        department: "Governance Operations",
      },
    });

    if (inviteError) {
      return json(req, { error: inviteError.message }, 400);
    }

    userId = inviteData.user?.id;
    invited = true;
  }

  if (!userId) {
    return json(req, { error: "Admin account could not be resolved" }, 500);
  }

  const { error: roleError } = await admin.from("user_roles").upsert(
    { user_id: userId, role: "admin" },
    { onConflict: "user_id,role" },
  );

  if (roleError) {
    return json(req, { error: roleError.message }, 500);
  }

  const { error: profileError } = await admin.from("profiles").upsert(
    {
      user_id: userId,
      display_name: "Nzube Admin",
      title: "Internal Administrator",
      department: "Governance Operations",
    },
    { onConflict: "user_id" },
  );

  if (profileError) {
    return json(req, { error: profileError.message }, 500);
  }

  return json(req, { success: true, email: ADMIN_EMAIL, invited, promotedExistingUser: !invited });
});
