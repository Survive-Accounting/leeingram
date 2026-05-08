-- V2 Campus Marketing schema additions (idempotent: ADD COLUMN IF NOT EXISTS)

-- ── campuses ────────────────────────────────────────────────────────
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS short_name text,
  ADD COLUMN IF NOT EXISTS school_type text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS state text,
  ADD COLUMN IF NOT EXISTS country text DEFAULT 'US',
  ADD COLUMN IF NOT EXISTS website_url text,
  ADD COLUMN IF NOT EXISTS accounting_department_name text,
  ADD COLUMN IF NOT EXISTS business_school_name text,
  ADD COLUMN IF NOT EXISTS adoption_source text,
  ADD COLUMN IF NOT EXISTS adoption_group text,
  ADD COLUMN IF NOT EXISTS textbook_track text,
  ADD COLUMN IF NOT EXISTS hipolabs_status text DEFAULT 'not_started',
  ADD COLUMN IF NOT EXISTS hipolabs_raw_json jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS ai_enrichment_status text DEFAULT 'not_started',
  ADD COLUMN IF NOT EXISTS ai_enrichment_raw_json jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS enrichment_confidence_notes text,
  ADD COLUMN IF NOT EXISTS landing_page_status text DEFAULT 'hidden',
  ADD COLUMN IF NOT EXISTS landing_page_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS landing_page_approved_by uuid,
  ADD COLUMN IF NOT EXISTS landing_page_notes text,
  ADD COLUMN IF NOT EXISTS generated_theme_json jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS course_aliases_json jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS marketing_notes text,
  ADD COLUMN IF NOT EXISTS outreach_status text DEFAULT 'not_started';

-- Constrain enumerated text values via CHECKs (drop+add for idempotency)
ALTER TABLE public.campuses DROP CONSTRAINT IF EXISTS campuses_textbook_track_check;
ALTER TABLE public.campuses
  ADD CONSTRAINT campuses_textbook_track_check
  CHECK (textbook_track IS NULL OR textbook_track IN ('intro','intermediate','both','unknown'));

ALTER TABLE public.campuses DROP CONSTRAINT IF EXISTS campuses_landing_page_status_check;
ALTER TABLE public.campuses
  ADD CONSTRAINT campuses_landing_page_status_check
  CHECK (landing_page_status IN ('hidden','needs_review','approved','live'));

-- Helpful filter indexes
CREATE INDEX IF NOT EXISTS idx_campuses_landing_page_status ON public.campuses(landing_page_status);
CREATE INDEX IF NOT EXISTS idx_campuses_ai_enrichment_status ON public.campuses(ai_enrichment_status);
CREATE INDEX IF NOT EXISTS idx_campuses_hipolabs_status ON public.campuses(hipolabs_status);
CREATE INDEX IF NOT EXISTS idx_campuses_adoption_group ON public.campuses(adoption_group);
CREATE INDEX IF NOT EXISTS idx_campuses_state ON public.campuses(state);

-- ── campus_courses ──────────────────────────────────────────────────
ALTER TABLE public.campus_courses
  ADD COLUMN IF NOT EXISTS course_match_confidence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS course_match_notes text,
  ADD COLUMN IF NOT EXISTS source text;

-- ── campus_pricing ──────────────────────────────────────────────────
ALTER TABLE public.campus_pricing
  ADD COLUMN IF NOT EXISTS pricing_tier text,
  ADD COLUMN IF NOT EXISTS access_period_key text,
  ADD COLUMN IF NOT EXISTS checkout_label text,
  ADD COLUMN IF NOT EXISTS internal_notes text;

CREATE INDEX IF NOT EXISTS idx_campus_pricing_tier ON public.campus_pricing(pricing_tier);
CREATE INDEX IF NOT EXISTS idx_campus_pricing_access_period ON public.campus_pricing(access_period_key);
