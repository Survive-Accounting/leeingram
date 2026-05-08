
CREATE TABLE IF NOT EXISTS public.reddit_search_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('manual_csv','arctic_shift','apify','reddit_api')),
  search_query text,
  subreddit text,
  date_from date,
  date_to date,
  max_results int NOT NULL DEFAULT 500,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','completed','failed','cancelled')),
  campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  posts_found int NOT NULL DEFAULT 0,
  posts_imported int NOT NULL DEFAULT 0,
  duplicates_skipped int NOT NULL DEFAULT 0,
  opportunities_created int NOT NULL DEFAULT 0,
  started_at timestamptz,
  finished_at timestamptz,
  error text,
  notes text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reddit_search_jobs_provider ON public.reddit_search_jobs(provider, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reddit_search_jobs_status ON public.reddit_search_jobs(status, created_at DESC);

ALTER TABLE public.reddit_search_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage reddit_search_jobs"
  ON public.reddit_search_jobs FOR ALL
  USING ((auth.jwt() ->> 'email') = 'lee@surviveaccounting.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'lee@surviveaccounting.com');

CREATE TRIGGER update_reddit_search_jobs_updated_at
  BEFORE UPDATE ON public.reddit_search_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
