ALTER TABLE public.reddit_search_jobs
  ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS locked_at timestamptz,
  ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_run_at timestamptz,
  ADD COLUMN IF NOT EXISTS log jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS apify_actor_id text;

CREATE INDEX IF NOT EXISTS idx_reddit_search_jobs_status ON public.reddit_search_jobs(status);
CREATE INDEX IF NOT EXISTS idx_reddit_search_jobs_provider ON public.reddit_search_jobs(provider);