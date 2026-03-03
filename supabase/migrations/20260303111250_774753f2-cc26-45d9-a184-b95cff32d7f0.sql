
CREATE TABLE public.setup_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  org_id text NOT NULL DEFAULT 'default',
  onboarding_completed boolean NOT NULL DEFAULT false,
  steps_completed jsonb NOT NULL DEFAULT '{}'::jsonb,
  dismissed_tips jsonb NOT NULL DEFAULT '[]'::jsonb,
  setup_progress_dismissed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, org_id)
);

ALTER TABLE public.setup_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own setup_status" ON public.setup_status FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert own setup_status" ON public.setup_status FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own setup_status" ON public.setup_status FOR UPDATE USING (user_id = auth.uid());

CREATE TRIGGER update_setup_status_updated_at BEFORE UPDATE ON public.setup_status FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
