ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS rmp_school_id text,
  ADD COLUMN IF NOT EXISTS rmp_school_url text,
  ADD COLUMN IF NOT EXISTS rmp_school_name text,
  ADD COLUMN IF NOT EXISTS rmp_match_status text NOT NULL DEFAULT 'not_started',
  ADD COLUMN IF NOT EXISTS rmp_match_confidence integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rmp_match_notes text,
  ADD COLUMN IF NOT EXISTS rmp_raw_matches_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS rmp_last_checked_at timestamptz;

ALTER TABLE public.campuses
  DROP CONSTRAINT IF EXISTS campuses_rmp_match_status_check;
ALTER TABLE public.campuses
  ADD CONSTRAINT campuses_rmp_match_status_check
  CHECK (rmp_match_status IN ('not_started','matched','needs_manual_match','no_match','unavailable','error'));

CREATE INDEX IF NOT EXISTS idx_campuses_rmp_match_status ON public.campuses(rmp_match_status);