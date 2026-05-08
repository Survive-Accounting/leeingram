DROP POLICY IF EXISTS "Admins manage reddit_scan_jobs" ON public.reddit_scan_jobs;
CREATE POLICY "Admins manage reddit_scan_jobs"
  ON public.reddit_scan_jobs
  FOR ALL
  USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['lee@surviveaccounting.com'::text, 'leeingram01@gmail.com'::text])))
  WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['lee@surviveaccounting.com'::text, 'leeingram01@gmail.com'::text])));