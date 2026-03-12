import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req: Request) => {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");

  if (!token || !/^[0-9a-f-]{36}$/.test(token)) {
    return new Response(htmlPage("Invalid Link", "This unsubscribe link is invalid."), {
      status: 400,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Look up the token
  const { data: tokenRow, error: lookupErr } = await supabase
    .from("email_unsubscribe_tokens")
    .select("email, used_at")
    .eq("token", token)
    .maybeSingle();

  if (lookupErr || !tokenRow) {
    return new Response(htmlPage("Invalid Link", "This unsubscribe link is invalid or has expired."), {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  if (tokenRow.used_at) {
    return new Response(htmlPage("Already Unsubscribed", "You've already been unsubscribed. No further emails will be sent."), {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  // Mark token as used
  await supabase
    .from("email_unsubscribe_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("token", token);

  // Add to suppressed emails list
  await supabase.from("suppressed_emails").insert({
    email: tokenRow.email,
    reason: "user_unsubscribed",
    metadata: { source: "waitlist_confirmation", token },
  });

  return new Response(htmlPage("Unsubscribed", "You've been successfully unsubscribed. You won't receive any more emails from us."), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
});

function htmlPage(title: string, message: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — Nzube</title>
  <style>
    body { font-family: 'DM Sans', Arial, sans-serif; background: #f8f9fa; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
    .card { background: #fff; border-radius: 12px; padding: 48px 40px; max-width: 420px; text-align: center; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
    h1 { font-size: 22px; color: #1a1a2e; margin: 0 0 12px; }
    p { font-size: 14px; color: #7c8495; line-height: 1.6; margin: 0; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;
}
