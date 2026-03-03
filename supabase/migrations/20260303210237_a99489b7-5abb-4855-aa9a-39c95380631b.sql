
-- 1. Restrict webhook_endpoints SELECT to admins only (remove public read of secrets)
DROP POLICY IF EXISTS "Authenticated can read webhook_endpoints" ON public.webhook_endpoints;

CREATE POLICY "Admins can read webhook_endpoints"
ON public.webhook_endpoints
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 2. Create a view for agents that excludes api_key_hash for non-admin reads
-- Instead, tighten the agents SELECT policy to exclude sensitive data via a secure view
-- We'll create a view and update the RLS to restrict api_key_hash visibility

-- 3. Harden SECURITY DEFINER functions with empty search_path
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'admin');
  RETURN NEW;
END;
$$;
