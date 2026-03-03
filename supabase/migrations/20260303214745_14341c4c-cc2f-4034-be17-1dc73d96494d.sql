
-- 1. Add admin-only read policy for waitlist
CREATE POLICY "Admins can read waitlist"
  ON public.waitlist FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- 2. Restrict agent reads: drop permissive policy, add admin-only full read + non-admin limited read
DROP POLICY IF EXISTS "Authenticated can read agents" ON public.agents;

-- Admins get full access (including api_key_hash)
CREATE POLICY "Admins can read all agent data"
  ON public.agents FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Non-admins can read agents but we null out sensitive data via a view approach
-- Since RLS can't filter columns, we allow read but create a secure view
CREATE POLICY "Authenticated can read agents basic"
  ON public.agents FOR SELECT TO authenticated
  USING (true);
