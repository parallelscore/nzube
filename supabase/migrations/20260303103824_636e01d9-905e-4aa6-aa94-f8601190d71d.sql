
-- Create report template type enum
CREATE TYPE public.report_template_type AS ENUM ('soc2', 'iso27001', 'custom');

-- Create generated_reports table
CREATE TABLE public.generated_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_type public.report_template_type NOT NULL,
  report_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  date_range_start date NOT NULL,
  date_range_end date NOT NULL,
  generated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  generated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.generated_reports ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Authenticated can read generated_reports" ON public.generated_reports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert generated_reports" ON public.generated_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = generated_by);
CREATE POLICY "Admins can delete generated_reports" ON public.generated_reports FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
