CREATE TABLE IF NOT EXISTS public.reddit_search_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id uuid NULL REFERENCES public.campuses(id) ON DELETE SET NULL,
  course_id uuid NULL REFERENCES public.courses(id) ON DELETE SET NULL,
  provider text NOT NULL DEFAULT 'arctic_shift',
  search_category text NOT NULL CHECK (search_category IN ('campus_pain','course_code','textbook','topic','subreddit_scan')),
  search_query text NOT NULL,
  subreddit text NULL,
  date_start date NULL,
  date_end date NULL,
  max_results integer NOT NULL DEFAULT 100,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','queued','running','completed','failed','skipped')),
  results_count integer NOT NULL DEFAULT 0,
  imported_count integer NOT NULL DEFAULT 0,
  duplicate_count integer NOT NULL DEFAULT 0,
  error_message text NULL,
  ai_reason text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz NULL
);

ALTER TABLE public.reddit_search_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin manage reddit_search_jobs"
  ON public.reddit_search_jobs FOR ALL
  USING (auth.jwt()->>'email' = 'lee@surviveaccounting.com')
  WITH CHECK (auth.jwt()->>'email' = 'lee@surviveaccounting.com');

CREATE TRIGGER reddit_search_jobs_updated_at
  BEFORE UPDATE ON public.reddit_search_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_reddit_search_jobs_campus ON public.reddit_search_jobs(campus_id);
CREATE INDEX IF NOT EXISTS idx_reddit_search_jobs_status ON public.reddit_search_jobs(status);
CREATE INDEX IF NOT EXISTS idx_reddit_search_jobs_category ON public.reddit_search_jobs(search_category);