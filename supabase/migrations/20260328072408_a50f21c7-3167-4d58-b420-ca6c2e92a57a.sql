-- Agent DID Documents: W3C-compliant sovereign identity for AI agents
CREATE TABLE public.agent_did_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  did text NOT NULL UNIQUE,
  did_document jsonb NOT NULL DEFAULT '{}'::jsonb,
  public_key_multibase text,
  compliance_certs text[] DEFAULT '{}'::text[],
  policy_lineage jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(agent_id)
);

ALTER TABLE public.agent_did_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage agent_did_documents"
  ON public.agent_did_documents FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can read agent_did_documents"
  ON public.agent_did_documents FOR SELECT TO authenticated
  USING (true);

-- Verifiable Credentials for cross-org agent loans
CREATE TABLE public.verifiable_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  issuer_did text NOT NULL,
  subject_did text NOT NULL,
  credential_type text NOT NULL DEFAULT 'AgentLoanCredential',
  source_environment_id uuid REFERENCES public.environments(id) ON DELETE SET NULL,
  target_environment_id uuid REFERENCES public.environments(id) ON DELETE SET NULL,
  claims jsonb NOT NULL DEFAULT '{}'::jsonb,
  proof jsonb NOT NULL DEFAULT '{}'::jsonb,
  issued_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone,
  revoked_at timestamp with time zone,
  status text NOT NULL DEFAULT 'active'
);

ALTER TABLE public.verifiable_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage verifiable_credentials"
  ON public.verifiable_credentials FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can read verifiable_credentials"
  ON public.verifiable_credentials FOR SELECT TO authenticated
  USING (true);

-- Service role insert for edge functions
CREATE POLICY "Service role can insert agent_did_documents"
  ON public.agent_did_documents FOR INSERT TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update agent_did_documents"
  ON public.agent_did_documents FOR UPDATE TO service_role
  USING (true);

CREATE POLICY "Service role can insert verifiable_credentials"
  ON public.verifiable_credentials FOR INSERT TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update verifiable_credentials"
  ON public.verifiable_credentials FOR UPDATE TO service_role
  USING (true);