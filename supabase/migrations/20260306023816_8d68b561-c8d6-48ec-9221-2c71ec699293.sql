
-- 1. Financial Budget System: Add budget fields to agents
ALTER TABLE public.agents 
  ADD COLUMN IF NOT EXISTS daily_budget_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS budget_used_today_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS budget_reset_at timestamp with time zone NOT NULL DEFAULT now();

-- 2. Budget Increase Requests table
CREATE TABLE public.budget_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid REFERENCES public.agents(id) ON DELETE CASCADE NOT NULL,
  requested_by text NOT NULL,
  requested_amount_cents integer NOT NULL,
  current_budget_cents integer NOT NULL DEFAULT 0,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
  reviewed_by uuid,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.budget_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage budget_requests" ON public.budget_requests
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated can read budget_requests" ON public.budget_requests
  FOR SELECT TO authenticated
  USING (true);

-- 3. Infrastructure Templates table
CREATE TABLE public.infrastructure_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  resource_type text NOT NULL,
  environment_id uuid REFERENCES public.environments(id),
  version text NOT NULL DEFAULT 'v1',
  locked_fields jsonb NOT NULL DEFAULT '{}',
  configurable_fields jsonb NOT NULL DEFAULT '[]',
  base_config jsonb NOT NULL DEFAULT '{}',
  estimated_monthly_cost_cents integer NOT NULL DEFAULT 0,
  created_by uuid,
  active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.infrastructure_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage infrastructure_templates" ON public.infrastructure_templates
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated can read infrastructure_templates" ON public.infrastructure_templates
  FOR SELECT TO authenticated
  USING (true);

-- 4. Add template_id to change_requests
ALTER TABLE public.change_requests 
  ADD COLUMN IF NOT EXISTS template_id uuid REFERENCES public.infrastructure_templates(id),
  ADD COLUMN IF NOT EXISTS estimated_cost_cents integer;

-- 5. Signed Intent fields on reasoning_ledger
ALTER TABLE public.reasoning_ledger
  ADD COLUMN IF NOT EXISTS intent_payload jsonb,
  ADD COLUMN IF NOT EXISTS intent_hash text,
  ADD COLUMN IF NOT EXISTS intent_signature text,
  ADD COLUMN IF NOT EXISTS signing_agent_id uuid REFERENCES public.agents(id);
