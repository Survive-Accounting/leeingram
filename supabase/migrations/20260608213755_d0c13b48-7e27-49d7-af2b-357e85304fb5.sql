
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'not_reviewed',
  ADD COLUMN IF NOT EXISTS course_codes_reviewed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS course_code_notes text,
  ADD COLUMN IF NOT EXISTS textbook_status text NOT NULL DEFAULT 'not_checked',
  ADD COLUMN IF NOT EXISTS textbook_notes text,
  ADD COLUMN IF NOT EXISTS colors_reviewed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS use_school_colors boolean,
  ADD COLUMN IF NOT EXISTS landing_page_reviewed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS approved_by text,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_notes text,
  ADD COLUMN IF NOT EXISTS ready_for_outreach boolean NOT NULL DEFAULT false;

ALTER TABLE public.campuses
  DROP CONSTRAINT IF EXISTS campuses_approval_status_check,
  ADD CONSTRAINT campuses_approval_status_check
    CHECK (approval_status IN ('not_reviewed','needs_review','approved','needs_fix'));

ALTER TABLE public.campuses
  DROP CONSTRAINT IF EXISTS campuses_textbook_status_check,
  ADD CONSTRAINT campuses_textbook_status_check
    CHECK (textbook_status IN ('same_textbook_confirmed','different_textbook','textbook_not_viewable','not_checked'));
