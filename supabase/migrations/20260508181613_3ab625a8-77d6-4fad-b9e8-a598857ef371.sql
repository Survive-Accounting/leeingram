ALTER TABLE public.reddit_sources
  ADD COLUMN IF NOT EXISTS last_scan_stats jsonb,
  ADD COLUMN IF NOT EXISTS last_scan_error text;

CREATE TABLE IF NOT EXISTS public.reddit_scan_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid REFERENCES public.reddit_sources(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  duration_ms integer,
  posts_scanned integer NOT NULL DEFAULT 0,
  posts_inserted integer NOT NULL DEFAULT 0,
  duplicates_skipped integer NOT NULL DEFAULT 0,
  opportunities_created integer NOT NULL DEFAULT 0,
  triaged_count integer NOT NULL DEFAULT 0,
  error text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_reddit_scan_logs_source ON public.reddit_scan_logs(source_id, started_at DESC);

ALTER TABLE public.reddit_scan_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage reddit_scan_logs" ON public.reddit_scan_logs;
CREATE POLICY "Admins manage reddit_scan_logs" ON public.reddit_scan_logs
  USING ((auth.jwt() ->> 'email') = ANY (ARRAY['lee@surviveaccounting.com','leeingram01@gmail.com']))
  WITH CHECK ((auth.jwt() ->> 'email') = ANY (ARRAY['lee@surviveaccounting.com','leeingram01@gmail.com']));