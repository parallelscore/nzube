
-- Remove redundant policy - with restrictive policies, both must pass,
-- so the admin-only policy already gates access. The basic one is unnecessary.
DROP POLICY IF EXISTS "Authenticated can read agents basic" ON public.agents;
