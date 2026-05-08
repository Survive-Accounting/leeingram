
DROP TABLE IF EXISTS public.reddit_search_jobs;

CREATE TABLE public.reddit_scan_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('manual_csv','arctic_shift','apify','reddit_api','va_research')),
  search_query text,
  subreddit text,
  campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL,
  date_start date,
  date_end date,
  max_results int NOT NULL DEFAULT 100,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','queued','running','completed','failed','canceled')),
  results_count int NOT NULL DEFAULT 0,
  imported_count int NOT NULL DEFAULT 0,
  duplicate_count int NOT NULL DEFAULT 0,
  error_message text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX idx_reddit_scan_jobs_provider ON public.reddit_scan_jobs(provider, created_at DESC);
CREATE INDEX idx_reddit_scan_jobs_status ON public.reddit_scan_jobs(status, created_at DESC);

ALTER TABLE public.reddit_scan_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage reddit_scan_jobs"
  ON public.reddit_scan_jobs FOR ALL
  USING ((auth.jwt() ->> 'email') = 'lee@surviveaccounting.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'lee@surviveaccounting.com');
