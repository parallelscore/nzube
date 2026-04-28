CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  lifecycle_status text NOT NULL DEFAULT 'onboarding',
  current_plan text NOT NULL DEFAULT 'private_beta',
  human_seats_used integer NOT NULL DEFAULT 0,
  human_seats_limit integer NOT NULL DEFAULT 0,
  agent_seats_used integer NOT NULL DEFAULT 0,
  agent_seats_limit integer NOT NULL DEFAULT 0,
  health_score integer NOT NULL DEFAULT 80,
  evaluation_latency_p95_ms integer NOT NULL DEFAULT 0,
  owner_name text,
  owner_email text,
  last_active_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage organizations" ON public.organizations;
CREATE POLICY "Admins can manage organizations"
ON public.organizations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.tenant_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider text NOT NULL,
  status text NOT NULL DEFAULT 'healthy',
  active boolean NOT NULL DEFAULT true,
  last_intent_at timestamptz,
  error_rate numeric NOT NULL DEFAULT 0,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tenant_integrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage tenant_integrations" ON public.tenant_integrations;
CREATE POLICY "Admins can manage tenant_integrations"
ON public.tenant_integrations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.tenant_scl_snippets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  snippet text NOT NULL,
  layer text NOT NULL DEFAULT 'culture',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tenant_scl_snippets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage tenant_scl_snippets" ON public.tenant_scl_snippets;
CREATE POLICY "Admins can manage tenant_scl_snippets"
ON public.tenant_scl_snippets
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.policy_inheritance_tree (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  parent_policy_id uuid,
  policy_id uuid,
  rule_name text NOT NULL,
  rule_type text NOT NULL DEFAULT 'safety',
  source_scope text NOT NULL DEFAULT 'global',
  target_scope text NOT NULL DEFAULT 'tenant',
  inheritance_mode text NOT NULL DEFAULT 'tighten_only',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.policy_inheritance_tree ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage policy_inheritance_tree" ON public.policy_inheritance_tree;
CREATE POLICY "Admins can manage policy_inheritance_tree"
ON public.policy_inheritance_tree
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.action_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  agent_id uuid,
  intent text NOT NULL,
  policy_result text NOT NULL,
  reasoning_trace jsonb NOT NULL DEFAULT '{}'::jsonb,
  policies_triggered text[] NOT NULL DEFAULT '{}'::text[],
  culture_corrected boolean NOT NULL DEFAULT false,
  culture_blocked boolean NOT NULL DEFAULT false,
  escalation_status text NOT NULL DEFAULT 'auto_approved',
  evaluation_latency_ms integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.action_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read action_logs" ON public.action_logs;
CREATE POLICY "Admins can read action_logs"
ON public.action_logs
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Admins can insert action_logs" ON public.action_logs;
CREATE POLICY "Admins can insert action_logs"
ON public.action_logs
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "No updates on action_logs" ON public.action_logs;
CREATE POLICY "No updates on action_logs"
ON public.action_logs
FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "No deletes on action_logs" ON public.action_logs;
CREATE POLICY "No deletes on action_logs"
ON public.action_logs
FOR DELETE
TO authenticated
USING (false);

CREATE TABLE IF NOT EXISTS public.agent_certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  agent_id uuid,
  agent_name text NOT NULL,
  skill_name text NOT NULL,
  status text NOT NULL DEFAULT 'verified',
  certified_by uuid,
  certified_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  evidence jsonb NOT NULL DEFAULT '{}'::jsonb
);

ALTER TABLE public.agent_certifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage agent_certifications" ON public.agent_certifications;
CREATE POLICY "Admins can manage agent_certifications"
ON public.agent_certifications
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.scl_template_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  template_name text NOT NULL,
  category text NOT NULL DEFAULT 'governance',
  adoption_count integer NOT NULL DEFAULT 0,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.scl_template_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage scl_template_usage" ON public.scl_template_usage;
CREATE POLICY "Admins can manage scl_template_usage"
ON public.scl_template_usage
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.audit_trace_exports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  exported_by uuid,
  export_type text NOT NULL DEFAULT 'reasoning_trace',
  trace_count integer NOT NULL DEFAULT 0,
  destination text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_trace_exports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage audit_trace_exports" ON public.audit_trace_exports;
CREATE POLICY "Admins can manage audit_trace_exports"
ON public.audit_trace_exports
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.beta_features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  globally_enabled boolean NOT NULL DEFAULT false,
  risk_level text NOT NULL DEFAULT 'medium',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.beta_features ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage beta_features" ON public.beta_features;
CREATE POLICY "Admins can manage beta_features"
ON public.beta_features
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.tenant_beta_features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  beta_feature_id uuid NOT NULL REFERENCES public.beta_features(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  enabled_by uuid,
  enabled_at timestamptz,
  UNIQUE (organization_id, beta_feature_id)
);

ALTER TABLE public.tenant_beta_features ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage tenant_beta_features" ON public.tenant_beta_features;
CREATE POLICY "Admins can manage tenant_beta_features"
ON public.tenant_beta_features
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_action_logs_org_created ON public.action_logs (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_action_logs_latency ON public.action_logs (evaluation_latency_ms);
CREATE INDEX IF NOT EXISTS idx_tenant_integrations_org_status ON public.tenant_integrations (organization_id, status);
CREATE INDEX IF NOT EXISTS idx_agent_certifications_org_status ON public.agent_certifications (organization_id, status);
CREATE INDEX IF NOT EXISTS idx_policy_tree_org_scope ON public.policy_inheritance_tree (organization_id, source_scope, target_scope);

DROP TRIGGER IF EXISTS update_organizations_updated_at ON public.organizations;
CREATE TRIGGER update_organizations_updated_at
BEFORE UPDATE ON public.organizations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_tenant_integrations_updated_at ON public.tenant_integrations;
CREATE TRIGGER update_tenant_integrations_updated_at
BEFORE UPDATE ON public.tenant_integrations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_tenant_scl_snippets_updated_at ON public.tenant_scl_snippets;
CREATE TRIGGER update_tenant_scl_snippets_updated_at
BEFORE UPDATE ON public.tenant_scl_snippets
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_policy_inheritance_tree_updated_at ON public.policy_inheritance_tree;
CREATE TRIGGER update_policy_inheritance_tree_updated_at
BEFORE UPDATE ON public.policy_inheritance_tree
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_beta_features_updated_at ON public.beta_features;
CREATE TRIGGER update_beta_features_updated_at
BEFORE UPDATE ON public.beta_features
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();