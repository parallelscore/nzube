ALTER TABLE public.change_requests ADD COLUMN shadow_mode boolean NOT NULL DEFAULT false;
ALTER TABLE public.change_requests ADD COLUMN shadow_original_status text DEFAULT NULL;