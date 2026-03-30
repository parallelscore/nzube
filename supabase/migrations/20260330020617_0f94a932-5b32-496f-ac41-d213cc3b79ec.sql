
-- Fix 1: Remove permissive SELECT on digest_recipients (admin ALL policy already covers admin reads)
DROP POLICY IF EXISTS "Authenticated can read digest_recipients" ON public.digest_recipients;

-- Fix 2: Remove unrestricted authenticated INSERT on audit_log to prevent log forgery
-- Service role insert policy already exists and will be used via edge functions
DROP POLICY IF EXISTS "Authenticated can insert audit_log" ON public.audit_log;
