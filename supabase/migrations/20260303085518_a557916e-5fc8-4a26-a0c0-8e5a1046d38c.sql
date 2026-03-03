
-- Create enums
CREATE TYPE public.policy_tier AS ENUM ('safety', 'compliance');
CREATE TYPE public.policy_severity AS ENUM ('critical', 'high', 'medium', 'low');
CREATE TYPE public.policy_status AS ENUM ('active', 'inactive', 'draft');
CREATE TYPE public.change_request_source AS ENUM ('agent', 'manual');
CREATE TYPE public.risk_level AS ENUM ('low', 'medium', 'high');
CREATE TYPE public.change_request_status AS ENUM ('pending_review', 'approved', 'rejected', 'auto_approved', 'blocked');
CREATE TYPE public.evaluation_result AS ENUM ('pass', 'fail', 'warning');
CREATE TYPE public.final_decision AS ENUM ('approved', 'rejected', 'escalated');
CREATE TYPE public.execution_status AS ENUM ('pending', 'executed', 'rolled_back', 'cancelled');
CREATE TYPE public.app_role AS ENUM ('admin', 'viewer');

-- User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Policies table
CREATE TABLE public.policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  tier policy_tier NOT NULL DEFAULT 'compliance',
  rule_logic JSONB,
  severity policy_severity NOT NULL DEFAULT 'medium',
  status policy_status NOT NULL DEFAULT 'draft',
  tags TEXT[] DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.policies ENABLE ROW LEVEL SECURITY;

-- Change requests table
CREATE TABLE public.change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  source change_request_source NOT NULL DEFAULT 'manual',
  agent_name TEXT,
  resource_type TEXT,
  proposed_config JSONB,
  risk_level risk_level NOT NULL DEFAULT 'low',
  status change_request_status NOT NULL DEFAULT 'pending_review',
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.change_requests ENABLE ROW LEVEL SECURITY;

-- Policy evaluations table
CREATE TABLE public.policy_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  change_request_id UUID REFERENCES public.change_requests(id) ON DELETE CASCADE NOT NULL,
  policy_id UUID REFERENCES public.policies(id) ON DELETE CASCADE NOT NULL,
  result evaluation_result NOT NULL,
  reasoning TEXT,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.policy_evaluations ENABLE ROW LEVEL SECURITY;

-- Reasoning ledger table
CREATE TABLE public.reasoning_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  change_request_id UUID REFERENCES public.change_requests(id) ON DELETE CASCADE NOT NULL,
  intent_summary TEXT,
  agent_plan TEXT,
  policies_evaluated INTEGER DEFAULT 0,
  policies_passed INTEGER DEFAULT 0,
  policies_failed INTEGER DEFAULT 0,
  final_decision final_decision NOT NULL,
  decision_reasoning TEXT,
  execution_status execution_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.reasoning_ledger ENABLE ROW LEVEL SECURITY;

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_policies_updated_at
  BEFORE UPDATE ON public.policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-assign admin role on first signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'admin');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS Policies

-- user_roles: users can read their own roles
CREATE POLICY "Users can read own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- policies: all authenticated can read, admins can write
CREATE POLICY "Authenticated can read policies" ON public.policies
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can insert policies" ON public.policies
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update policies" ON public.policies
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete policies" ON public.policies
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- change_requests: all authenticated can read, authenticated can insert, admins can update/delete
CREATE POLICY "Authenticated can read change_requests" ON public.change_requests
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can insert change_requests" ON public.change_requests
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Admins can update change_requests" ON public.change_requests
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete change_requests" ON public.change_requests
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- policy_evaluations: all authenticated can read, admins can write
CREATE POLICY "Authenticated can read policy_evaluations" ON public.policy_evaluations
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can insert policy_evaluations" ON public.policy_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Also allow authenticated users to insert (for simulation feature)
CREATE POLICY "Authenticated can insert policy_evaluations for sim" ON public.policy_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- reasoning_ledger: all authenticated can read, admins + authenticated can insert
CREATE POLICY "Authenticated can read reasoning_ledger" ON public.reasoning_ledger
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can insert reasoning_ledger" ON public.reasoning_ledger
  FOR INSERT TO authenticated
  WITH CHECK (true);
