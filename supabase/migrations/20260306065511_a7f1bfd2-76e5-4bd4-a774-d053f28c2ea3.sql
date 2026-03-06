
-- Table to store configurable digest recipients
CREATE TABLE public.digest_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  name text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.digest_recipients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage digest_recipients" ON public.digest_recipients
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can read digest_recipients" ON public.digest_recipients
  FOR SELECT TO authenticated
  USING (true);

-- Table to store generated shadow digests
CREATE TABLE public.shadow_digests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  generated_at timestamp with time zone NOT NULL DEFAULT now(),
  generated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  period_start timestamp with time zone NOT NULL,
  period_end timestamp with time zone NOT NULL,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_shadow_violations integer NOT NULL DEFAULT 0,
  total_would_have_blocked integer NOT NULL DEFAULT 0,
  recipient_count integer NOT NULL DEFAULT 0,
  trigger_type text NOT NULL DEFAULT 'manual'
);

ALTER TABLE public.shadow_digests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage shadow_digests" ON public.shadow_digests
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can read shadow_digests" ON public.shadow_digests
  FOR SELECT TO authenticated
  USING (true);
