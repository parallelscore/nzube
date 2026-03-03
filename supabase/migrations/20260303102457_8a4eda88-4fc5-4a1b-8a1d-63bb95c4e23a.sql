
-- Add trust scoring columns to agents table
ALTER TABLE public.agents ADD COLUMN IF NOT EXISTS trust_score integer NOT NULL DEFAULT 50;
ALTER TABLE public.agents ADD COLUMN IF NOT EXISTS trust_score_history jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.agents ADD COLUMN IF NOT EXISTS auto_trust_enabled boolean NOT NULL DEFAULT true;
