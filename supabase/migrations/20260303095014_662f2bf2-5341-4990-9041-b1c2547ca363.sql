
-- Create enums
CREATE TYPE public.agent_trust_level AS ENUM ('new', 'trusted', 'restricted');
CREATE TYPE public.agent_status AS ENUM ('active', 'inactive', 'suspended');

-- Create agents table
CREATE TABLE public.agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  owner text,
  owner_email text,
  authorized_resources text[] DEFAULT '{}',
  trust_level agent_trust_level NOT NULL DEFAULT 'new',
  status agent_status NOT NULL DEFAULT 'active',
  api_key_hash text,
  total_requests integer NOT NULL DEFAULT 0,
  total_approved integer NOT NULL DEFAULT 0,
  total_blocked integer NOT NULL DEFAULT 0,
  total_violations integer NOT NULL DEFAULT 0,
  last_active_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Authenticated can read agents" ON public.agents FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert agents" ON public.agents FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update agents" ON public.agents FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete agents" ON public.agents FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Updated_at trigger
CREATE TRIGGER update_agents_updated_at BEFORE UPDATE ON public.agents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
