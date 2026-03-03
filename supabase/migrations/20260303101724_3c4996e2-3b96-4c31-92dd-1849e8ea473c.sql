
-- Create environment criticality enum
CREATE TYPE public.environment_criticality AS ENUM ('critical', 'high', 'medium', 'low');

-- Create environments table
CREATE TABLE public.environments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  display_name text,
  description text,
  criticality environment_criticality NOT NULL DEFAULT 'medium',
  color text DEFAULT '#6366F1',
  icon text DEFAULT '🔹',
  auto_approve_enabled boolean NOT NULL DEFAULT false,
  require_approval_from text[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.environments ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Authenticated can read environments" ON public.environments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert environments" ON public.environments FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update environments" ON public.environments FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete environments" ON public.environments FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- Add environment columns to existing tables
ALTER TABLE public.policies ADD COLUMN applicable_environments uuid[] DEFAULT NULL;
ALTER TABLE public.change_requests ADD COLUMN environment_id uuid REFERENCES public.environments(id) DEFAULT NULL;
ALTER TABLE public.agents ADD COLUMN authorized_environments uuid[] DEFAULT '{}';

-- Seed default environments
INSERT INTO public.environments (name, display_name, description, criticality, color, icon, auto_approve_enabled) VALUES
  ('production', 'Production', 'Live production environment serving real users', 'critical', '#EF4444', '🔴', false),
  ('staging', 'Staging', 'Pre-production environment for final testing', 'medium', '#F59E0B', '🟡', true),
  ('development', 'Development', 'Development and experimentation environment', 'low', '#22C55E', '🟢', true);
