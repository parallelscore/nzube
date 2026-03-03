
-- Drop the overly permissive policies
DROP POLICY IF EXISTS "Admins can insert policy_evaluations" ON public.policy_evaluations;
DROP POLICY IF EXISTS "Authenticated can insert policy_evaluations for sim" ON public.policy_evaluations;
DROP POLICY IF EXISTS "Authenticated can insert reasoning_ledger" ON public.reasoning_ledger;

-- Replace with scoped policies: user must own the related change_request
CREATE POLICY "Authenticated can insert policy_evaluations" ON public.policy_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.change_requests
      WHERE id = change_request_id AND created_by = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Authenticated can insert reasoning_ledger" ON public.reasoning_ledger
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.change_requests
      WHERE id = change_request_id AND created_by = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );
