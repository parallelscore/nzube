-- Stop publishing change request row changes over Realtime to prevent broad channel subscription exposure.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'change_requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE public.change_requests;
  END IF;
END $$;

-- Add an explicit admin-only read policy for digest recipient email addresses.
-- The existing admin manage policy remains in place for create/edit/delete behavior.
DROP POLICY IF EXISTS "Admins can read digest_recipients" ON public.digest_recipients;
CREATE POLICY "Admins can read digest_recipients"
ON public.digest_recipients
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));