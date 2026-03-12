import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as React from "npm:react@18.3.1";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { InviteEmail } from "../_shared/email-templates/invite.tsx";

const SITE_NAME = "Nzube";
const SENDER_DOMAIN = "notify.nzube.xyz";
const FROM_DOMAIN = "nzube.xyz";

serve(async (req: Request) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify the caller is authenticated
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Verify admin role
    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { authorization: authHeader } } }
    );
    const { data: { user } } = await anonClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { waitlist_id } = await req.json();
    if (!waitlist_id) {
      return new Response(JSON.stringify({ error: "waitlist_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch waitlist entry
    const { data: entry, error: fetchErr } = await supabase
      .from("waitlist")
      .select("*")
      .eq("id", waitlist_id)
      .single();

    if (fetchErr || !entry) {
      return new Response(JSON.stringify({ error: "Entry not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (entry.status === "invited") {
      return new Response(JSON.stringify({ error: "Already invited" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if email is suppressed
    const { data: suppressed } = await supabase
      .from("suppressed_emails")
      .select("id")
      .eq("email", entry.work_email)
      .maybeSingle();

    if (suppressed) {
      return new Response(JSON.stringify({ error: "Email is unsubscribed" }), {
        status: 422,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate invite via Supabase Auth
    const { data: inviteData, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(
      entry.work_email,
      { redirectTo: `${Deno.env.get("SUPABASE_URL")?.replace('.supabase.co', '.lovable.app') || 'https://nzube.xyz'}/auth` }
    );

    // Even if native invite fails (e.g. user exists), send branded email
    const siteUrl = "https://nzube.xyz";
    const confirmationUrl = `${siteUrl}/auth`;

    const html = await renderAsync(
      React.createElement(InviteEmail, {
        siteName: SITE_NAME,
        siteUrl: siteUrl,
        confirmationUrl: confirmationUrl,
      })
    );

    const text = await renderAsync(
      React.createElement(InviteEmail, {
        siteName: SITE_NAME,
        siteUrl: siteUrl,
        confirmationUrl: confirmationUrl,
      }),
      { plainText: true }
    );

    const messageId = crypto.randomUUID();

    await supabase.from("email_send_log").insert({
      message_id: messageId,
      template_name: "invite",
      recipient_email: entry.work_email,
      status: "pending",
    });

    await supabase.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        message_id: messageId,
        to: entry.work_email,
        from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
        sender_domain: SENDER_DOMAIN,
        subject: `You're invited to Nzube`,
        html,
        text,
        purpose: "transactional",
        label: "invite",
        queued_at: new Date().toISOString(),
      },
    });

    // Mark as invited
    await supabase
      .from("waitlist")
      .update({ status: "invited", invited_at: new Date().toISOString() })
      .eq("id", waitlist_id);

    console.log("Invite sent", { to: entry.work_email, name: entry.full_name });

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("send-invite error", err);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
