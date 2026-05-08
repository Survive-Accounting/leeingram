DROP POLICY IF EXISTS "Admins manage reddit_scan_jobs" ON public.reddit_scan_jobs;

CREATE POLICY "Admins manage reddit_scan_jobs"
ON public.reddit_scan_jobs
FOR ALL
USING (
  (auth.jwt() ->> 'email') = ANY (
    ARRAY[
      'lee@surviveaccounting.com',
      'leeingram01@gmail.com',
      'lee@survivestudios.com'
    ]
  )
)
WITH CHECK (
  (auth.jwt() ->> 'email') = ANY (
    ARRAY[
      'lee@surviveaccounting.com',
      'leeingram01@gmail.com',
      'lee@survivestudios.com'
    ]
  )
);