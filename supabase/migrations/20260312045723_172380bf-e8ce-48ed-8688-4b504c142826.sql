ALTER TABLE public.waitlist
  ADD COLUMN status text NOT NULL DEFAULT 'pending',
  ADD COLUMN invited_at timestamp with time zone;