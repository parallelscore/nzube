
-- Add RLS policies on storage.objects for email-assets bucket
-- Allow public reads (bucket is public for email template images/logos)
CREATE POLICY "Public can read email assets"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'email-assets');

-- Only service_role can upload/modify email assets
CREATE POLICY "Service role can upload email assets"
  ON storage.objects FOR INSERT TO service_role
  WITH CHECK (bucket_id = 'email-assets');

CREATE POLICY "Service role can update email assets"
  ON storage.objects FOR UPDATE TO service_role
  USING (bucket_id = 'email-assets');

CREATE POLICY "Service role can delete email assets"
  ON storage.objects FOR DELETE TO service_role
  USING (bucket_id = 'email-assets');
