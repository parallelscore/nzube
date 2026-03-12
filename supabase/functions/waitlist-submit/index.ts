import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as React from "npm:react@18.3.1";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { WaitlistNotificationEmail } from "../_shared/email-templates/waitlist-notification.tsx";
import { WaitlistConfirmationEmail } from "../_shared/email-templates/waitlist-confirmation.tsx";

const ALLOWED_ORIGINS = [
  'https://intentos.lovable.app',
  'https://id-preview--19dca20f-66af-4d3b-8f96-f9a2df8c75e5.lovable.app',
  'http://localhost:5173',
  'http://localhost:8080',
  'https://www.nzube.xyz',
  'https://nzube.xyz',
];

// Also allow *.lovableproject.com preview domains
function isAllowedOrigin(origin: string): boolean {
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(origin)) return true;
  return false;
}

const NOTIFICATION_EMAIL = 'cu3126@gmail.com';
const SITE_NAME = 'Nzube';
const SENDER_DOMAIN = 'notify.nzube.xyz';
const FROM_DOMAIN = 'nzube.xyz';

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0],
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

    // Send notification email to team (fire-and-forget, don't block the response)
    try {
      const submittedAt = new Date().toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'America/New_York',
      });

      const html = await renderAsync(
        React.createElement(WaitlistNotificationEmail, {
          fullName: cleanName,
          workEmail: cleanEmail,
          company: cleanCompany,
          role: cleanRole,
          agentCount: cleanAgentCount,
          submittedAt,
        })
      );

      const text = await renderAsync(
        React.createElement(WaitlistNotificationEmail, {
          fullName: cleanName,
          workEmail: cleanEmail,
          company: cleanCompany,
          role: cleanRole,
          agentCount: cleanAgentCount,
          submittedAt,
        }),
        { plainText: true }
      );

      const messageId = crypto.randomUUID();

      await supabase.from('email_send_log').insert({
        message_id: messageId,
        template_name: 'waitlist_notification',
        recipient_email: NOTIFICATION_EMAIL,
        status: 'pending',
      });

      await supabase.rpc('enqueue_email', {
        queue_name: 'auth_emails',
        payload: {
          message_id: messageId,
          to: NOTIFICATION_EMAIL,
          from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
          sender_domain: SENDER_DOMAIN,
          subject: `New waitlist request: ${cleanName} @ ${cleanCompany}`,
          html,
          text,
          purpose: 'transactional',
          label: 'waitlist_notification',
          queued_at: new Date().toISOString(),
        },
      });

      console.log('Waitlist notification enqueued', { to: NOTIFICATION_EMAIL, name: cleanName });
    } catch (emailErr) {
      // Don't fail the waitlist submission if email fails
      console.error('Failed to send waitlist notification email', emailErr);
    }

    // Send confirmation email to the applicant (fire-and-forget)
    try {
      // Generate unsubscribe token
      const unsubToken = crypto.randomUUID();
      await supabase.from('email_unsubscribe_tokens').insert({
        email: cleanEmail,
        token: unsubToken,
      });
      const unsubscribeUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/email-unsubscribe?token=${unsubToken}`;

      const confirmHtml = await renderAsync(
        React.createElement(WaitlistConfirmationEmail, { fullName: cleanName, unsubscribeUrl })
      );
      const confirmText = await renderAsync(
        React.createElement(WaitlistConfirmationEmail, { fullName: cleanName, unsubscribeUrl }),
        { plainText: true }
      );

      const confirmMessageId = crypto.randomUUID();

      await supabase.from('email_send_log').insert({
        message_id: confirmMessageId,
        template_name: 'waitlist_confirmation',
        recipient_email: cleanEmail,
        status: 'pending',
      });

      await supabase.rpc('enqueue_email', {
        queue_name: 'transactional_emails',
        payload: {
          message_id: confirmMessageId,
          to: cleanEmail,
          from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
          sender_domain: SENDER_DOMAIN,
          subject: `You're on the list — welcome to Nzube`,
          html: confirmHtml,
          text: confirmText,
          purpose: 'transactional',
          label: 'waitlist_confirmation',
          queued_at: new Date().toISOString(),
        },
      });

      console.log('Waitlist confirmation enqueued', { to: cleanEmail, name: cleanName });
    } catch (confirmErr) {
      console.error('Failed to send waitlist confirmation email', confirmErr);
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
