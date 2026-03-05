
-- Restrict audit_log SELECT to admins only (protects ip_address, session_id, actor_id)
DROP POLICY IF EXISTS "Authenticated can read audit_log" ON public.audit_log;

CREATE POLICY "Admins can read audit_log"
  ON public.audit_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
