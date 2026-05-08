ALTER TABLE public.reddit_opportunities
  ADD COLUMN IF NOT EXISTS reply_status text NOT NULL DEFAULT 'not_started',
  ADD COLUMN IF NOT EXISTS replied_at timestamptz,
  ADD COLUMN IF NOT EXISTS reply_notes text;

ALTER TABLE public.reddit_opportunities
  DROP CONSTRAINT IF EXISTS reddit_opportunities_reply_status_check;

ALTER TABLE public.reddit_opportunities
  ADD CONSTRAINT reddit_opportunities_reply_status_check
  CHECK (reply_status IN ('not_started','drafted','copied','posted','skipped'));

CREATE INDEX IF NOT EXISTS idx_reddit_opp_reply_status
  ON public.reddit_opportunities (reply_status);