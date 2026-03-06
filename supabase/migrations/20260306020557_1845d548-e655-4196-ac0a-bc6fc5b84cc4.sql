ALTER TABLE public.change_requests ADD COLUMN IF NOT EXISTS current_config jsonb DEFAULT NULL;
ALTER TABLE public.change_requests ADD COLUMN IF NOT EXISTS agent_id uuid REFERENCES public.agents(id) DEFAULT NULL;

COMMENT ON COLUMN public.change_requests.current_config IS 'The current state of the resource before the proposed change, used for diff-based evaluation';
COMMENT ON COLUMN public.change_requests.agent_id IS 'Reference to the agent that submitted this change request';