
-- Widget type enum
CREATE TYPE public.widget_type AS ENUM (
  'total_change_requests',
  'auto_approval_rate',
  'policy_violations_caught',
  'avg_review_time',
  'days_since_critical_violation',
  'active_agents_count',
  'safety_adherence_rate',
  'compliance_adherence_rate',
  'pending_approvals_count',
  'changes_over_time',
  'policy_violations_by_type',
  'agent_performance_comparison',
  'risk_distribution',
  'evaluation_outcomes_trend',
  'recent_activity',
  'pending_reviews',
  'agent_alerts',
  'recent_policy_changes',
  'top_violated_policies',
  'policy_health_score',
  'compliance_summary',
  'quick_actions'
);

-- Dashboard configs table
CREATE TABLE public.dashboard_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT 'My Dashboard',
  is_default boolean NOT NULL DEFAULT false,
  layout jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dashboard_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own dashboards" ON public.dashboard_configs FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert own dashboards" ON public.dashboard_configs FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own dashboards" ON public.dashboard_configs FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Users can delete own dashboards" ON public.dashboard_configs FOR DELETE USING (user_id = auth.uid());

-- Dashboard widgets table
CREATE TABLE public.dashboard_widgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dashboard_id uuid NOT NULL REFERENCES public.dashboard_configs(id) ON DELETE CASCADE,
  widget_type public.widget_type NOT NULL,
  position jsonb NOT NULL DEFAULT '{"row":0,"col":0,"width":3,"height":1}'::jsonb,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dashboard_widgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own widgets" ON public.dashboard_widgets FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.dashboard_configs WHERE id = dashboard_widgets.dashboard_id AND user_id = auth.uid())
);
CREATE POLICY "Users can insert own widgets" ON public.dashboard_widgets FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.dashboard_configs WHERE id = dashboard_widgets.dashboard_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update own widgets" ON public.dashboard_widgets FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.dashboard_configs WHERE id = dashboard_widgets.dashboard_id AND user_id = auth.uid())
);
CREATE POLICY "Users can delete own widgets" ON public.dashboard_widgets FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.dashboard_configs WHERE id = dashboard_widgets.dashboard_id AND user_id = auth.uid())
);

-- Trigger for updated_at
CREATE TRIGGER update_dashboard_configs_updated_at
  BEFORE UPDATE ON public.dashboard_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
