
-- Create new enums
CREATE TYPE public.team_member_role AS ENUM ('member', 'lead', 'admin');
CREATE TYPE public.approval_decision_type AS ENUM ('approved', 'rejected', 'delegated');

-- Teams table
CREATE TABLE public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read teams" ON public.teams FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage teams" ON public.teams FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Team members table
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.team_member_role NOT NULL DEFAULT 'member',
  can_approve boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, user_id)
);
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read team_members" ON public.team_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage team_members" ON public.team_members FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Approval chains table
CREATE TABLE public.approval_chains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  environment_id uuid REFERENCES public.environments(id) ON DELETE SET NULL,
  risk_level_trigger public.risk_level NOT NULL DEFAULT 'high',
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  require_all_steps boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.approval_chains ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read approval_chains" ON public.approval_chains FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage approval_chains" ON public.approval_chains FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Approval decisions table
CREATE TABLE public.approval_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  change_request_id uuid NOT NULL REFERENCES public.change_requests(id) ON DELETE CASCADE,
  approval_chain_id uuid NOT NULL REFERENCES public.approval_chains(id) ON DELETE CASCADE,
  step_number integer NOT NULL,
  approver_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decision public.approval_decision_type NOT NULL,
  notes text,
  decided_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.approval_decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read approval_decisions" ON public.approval_decisions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert approval_decisions" ON public.approval_decisions FOR INSERT TO authenticated WITH CHECK (auth.uid() = approver_id);

-- Add columns to change_requests
ALTER TABLE public.change_requests ADD COLUMN IF NOT EXISTS approval_chain_id uuid REFERENCES public.approval_chains(id) ON DELETE SET NULL;
ALTER TABLE public.change_requests ADD COLUMN IF NOT EXISTS current_approval_step integer;
ALTER TABLE public.change_requests ADD COLUMN IF NOT EXISTS approval_status jsonb;
