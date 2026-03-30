
-- Create enums for skill governance
CREATE TYPE public.skill_tier AS ENUM ('org', 'methodology', 'personal');
CREATE TYPE public.skill_status AS ENUM ('draft', 'active', 'archived');
CREATE TYPE public.certification_status AS ENUM ('active', 'revoked', 'expired');
CREATE TYPE public.seniority_level AS ENUM ('executive', 'director', 'manager', 'senior', 'mid', 'junior', 'intern');

-- ============================================
-- Table 1: skills — The skill catalog
-- ============================================
CREATE TABLE public.skills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  tier skill_tier NOT NULL DEFAULT 'org',
  category TEXT NOT NULL DEFAULT 'General',
  status skill_status NOT NULL DEFAULT 'draft',
  owner_id UUID,
  team_scope TEXT[] DEFAULT '{}',
  environment_scope UUID[] DEFAULT '{}',
  behavior_rules JSONB DEFAULT '{}'::jsonb,
  linked_policy_ids UUID[] DEFAULT '{}',
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

-- Admins can manage all skills
CREATE POLICY "Admins can manage skills"
  ON public.skills FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Authenticated can read active skills
CREATE POLICY "Authenticated can read skills"
  ON public.skills FOR SELECT TO authenticated
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_skills_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- Table 2: skill_certifications
-- ============================================
CREATE TABLE public.skill_certifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  certified_by UUID,
  certified_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  status certification_status NOT NULL DEFAULT 'active',
  evidence JSONB DEFAULT '{}'::jsonb,
  UNIQUE (agent_id, skill_id)
);

ALTER TABLE public.skill_certifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage skill_certifications"
  ON public.skill_certifications FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can read skill_certifications"
  ON public.skill_certifications FOR SELECT TO authenticated
  USING (true);

-- ============================================
-- Table 3: scl_rules — Soft-Constraint Language
-- ============================================
CREATE TABLE public.scl_rules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  skill_id UUID REFERENCES public.skills(id) ON DELETE SET NULL,
  natural_language TEXT NOT NULL,
  compiled_constraint JSONB DEFAULT '{}'::jsonb,
  applies_to_tiers TEXT[] DEFAULT '{}',
  department_scope TEXT[] DEFAULT '{}',
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.scl_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage scl_rules"
  ON public.scl_rules FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can read scl_rules"
  ON public.scl_rules FOR SELECT TO authenticated
  USING (true);

-- ============================================
-- Table 4: social_graph_context
-- ============================================
CREATE TABLE public.social_graph_context (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  display_name TEXT NOT NULL,
  title TEXT,
  department TEXT,
  seniority_level seniority_level NOT NULL DEFAULT 'mid',
  reports_to UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.social_graph_context ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage social_graph_context"
  ON public.social_graph_context FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can read social_graph_context"
  ON public.social_graph_context FOR SELECT TO authenticated
  USING (true);

CREATE TRIGGER update_social_graph_context_updated_at
  BEFORE UPDATE ON public.social_graph_context
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
