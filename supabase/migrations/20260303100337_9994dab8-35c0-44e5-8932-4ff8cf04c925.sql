
-- Create enums for audit log
CREATE TYPE public.audit_actor_type AS ENUM ('user', 'agent', 'system');
CREATE TYPE public.audit_action AS ENUM (
  'policy_created', 'policy_updated', 'policy_deleted', 'policy_activated', 'policy_deactivated',
  'change_request_submitted', 'change_request_auto_approved', 'change_request_approved', 'change_request_rejected', 'change_request_blocked',
  'agent_registered', 'agent_suspended', 'agent_trust_changed', 'agent_key_regenerated',
  'simulation_run', 'report_exported', 'user_login', 'user_logout'
);

-- Create audit_log table
CREATE TABLE public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp timestamptz NOT NULL DEFAULT now(),
  actor_type audit_actor_type NOT NULL DEFAULT 'user',
  actor_id text NOT NULL,
  action audit_action NOT NULL,
  resource_type text,
  resource_id text,
  details jsonb DEFAULT '{}',
  previous_state jsonb,
  new_state jsonb,
  ip_address text,
  session_id text
);

-- Enable RLS
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Append-only policies
CREATE POLICY "Authenticated can insert audit_log" ON public.audit_log FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Service role can insert audit_log" ON public.audit_log FOR INSERT TO service_role WITH CHECK (true);
CREATE POLICY "Authenticated can read audit_log" ON public.audit_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "No updates on audit_log" ON public.audit_log FOR UPDATE TO authenticated USING (false);
CREATE POLICY "No deletes on audit_log" ON public.audit_log FOR DELETE TO authenticated USING (false);

-- Index for common queries
CREATE INDEX idx_audit_log_timestamp ON public.audit_log (timestamp DESC);
CREATE INDEX idx_audit_log_resource ON public.audit_log (resource_type, resource_id);
CREATE INDEX idx_audit_log_action ON public.audit_log (action);
