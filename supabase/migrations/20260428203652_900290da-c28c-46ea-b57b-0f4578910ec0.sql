-- Tighten overly permissive waitlist writes while preserving public signup flow
DROP POLICY IF EXISTS "Anyone can insert into waitlist" ON public.waitlist;
CREATE POLICY "Validated public waitlist submissions"
ON public.waitlist
FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(btrim(full_name)) BETWEEN 2 AND 160
  AND length(btrim(company)) BETWEEN 2 AND 160
  AND length(btrim(role)) BETWEEN 2 AND 120
  AND length(btrim(agent_count)) BETWEEN 1 AND 80
  AND work_email = lower(btrim(work_email))
  AND work_email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
  AND status = 'pending'
  AND invited_at IS NULL
);

-- Restrict webhook delivery writes to backend service execution only
DROP POLICY IF EXISTS "Service can insert webhook_deliveries" ON public.webhook_deliveries;
CREATE POLICY "Service role can insert webhook_deliveries"
ON public.webhook_deliveries
FOR INSERT
TO service_role
WITH CHECK (auth.role() = 'service_role');

-- Replace service-role true predicates with explicit backend-only predicates
DROP POLICY IF EXISTS "Service role can insert agent_did_documents" ON public.agent_did_documents;
CREATE POLICY "Service role can insert agent_did_documents"
ON public.agent_did_documents
FOR INSERT
TO service_role
WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can update agent_did_documents" ON public.agent_did_documents;
CREATE POLICY "Service role can update agent_did_documents"
ON public.agent_did_documents
FOR UPDATE
TO service_role
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can insert audit_log" ON public.audit_log;
CREATE POLICY "Service role can insert audit_log"
ON public.audit_log
FOR INSERT
TO service_role
WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can insert verifiable_credentials" ON public.verifiable_credentials;
CREATE POLICY "Service role can insert verifiable_credentials"
ON public.verifiable_credentials
FOR INSERT
TO service_role
WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can update verifiable_credentials" ON public.verifiable_credentials;
CREATE POLICY "Service role can update verifiable_credentials"
ON public.verifiable_credentials
FOR UPDATE
TO service_role
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

-- Limit public reads in the email-assets bucket to the single known asset instead of allowing broad listing
DROP POLICY IF EXISTS "Public can read email assets" ON storage.objects;
CREATE POLICY "Public can read published email assets"
ON storage.objects
FOR SELECT
TO public
USING (
  bucket_id = 'email-assets'
  AND name IN ('nzube-icon.png')
);

-- Make role checks invoker-safe so RLS can use the helper without exposing a SECURITY DEFINER RPC
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;

-- Remove direct API execution rights from privileged backend-only SECURITY DEFINER helpers
REVOKE ALL ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;

REVOKE ALL ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;

REVOKE ALL ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;