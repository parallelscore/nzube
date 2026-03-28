-- Add Proof of Intent block fields to reasoning_ledger
ALTER TABLE public.reasoning_ledger
  ADD COLUMN context_window_hash text,
  ADD COLUMN previous_block_hash text,
  ADD COLUMN redaction_manifest jsonb DEFAULT '[]'::jsonb;