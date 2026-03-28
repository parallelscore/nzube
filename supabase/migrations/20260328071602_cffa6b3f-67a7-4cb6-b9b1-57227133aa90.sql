-- Add parent environment support for hierarchy
ALTER TABLE public.environments ADD COLUMN parent_environment_id uuid REFERENCES public.environments(id) ON DELETE SET NULL;

-- Add culture tier to policy_tier enum
ALTER TYPE public.policy_tier ADD VALUE IF NOT EXISTS 'culture';