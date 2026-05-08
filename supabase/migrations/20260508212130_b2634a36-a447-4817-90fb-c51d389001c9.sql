
-- Add search_target to reddit_search_jobs and expand allowed statuses
ALTER TABLE public.reddit_search_jobs
  ADD COLUMN IF NOT EXISTS search_target text NOT NULL DEFAULT 'posts';

ALTER TABLE public.reddit_search_jobs
  DROP CONSTRAINT IF EXISTS reddit_search_jobs_search_target_check;
ALTER TABLE public.reddit_search_jobs
  ADD CONSTRAINT reddit_search_jobs_search_target_check
  CHECK (search_target IN ('posts', 'comments', 'both'));

ALTER TABLE public.reddit_search_jobs
  DROP CONSTRAINT IF EXISTS reddit_search_jobs_status_check;
ALTER TABLE public.reddit_search_jobs
  ADD CONSTRAINT reddit_search_jobs_status_check
  CHECK (status IN ('planned','queued','running','completed','failed','skipped','paused','manual_required'));
