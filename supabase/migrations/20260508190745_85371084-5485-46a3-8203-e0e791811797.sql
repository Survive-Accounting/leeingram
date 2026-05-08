CREATE TABLE IF NOT EXISTS public.campus_tam_estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id uuid NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  source_type text NOT NULL DEFAULT 'ai_estimate'
    CHECK (source_type IN ('college_scorecard','ipeds','public_course_schedule','opensyllabus_proxy','adoption_proxy','ai_estimate','manual_override','unavailable')),
  source_year text,
  source_url text,
  confidence_score integer NOT NULL DEFAULT 0,
  confidence_label text NOT NULL DEFAULT 'low'
    CHECK (confidence_label IN ('high','medium','low','unknown')),
  undergraduate_enrollment integer,
  total_enrollment integer,
  business_school_enrollment integer,
  accounting_major_estimate integer,
  accounting_completions integer,
  business_completions integer,
  adoption_count_intro integer NOT NULL DEFAULT 0,
  adoption_count_intermediate integer NOT NULL DEFAULT 0,
  adoption_count_total integer NOT NULL DEFAULT 0,
  adoption_tracks jsonb NOT NULL DEFAULT '[]'::jsonb,
  adoption_sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  tam_intro1_low integer NOT NULL DEFAULT 0,
  tam_intro1_base integer NOT NULL DEFAULT 0,
  tam_intro1_high integer NOT NULL DEFAULT 0,
  tam_intro2_low integer NOT NULL DEFAULT 0,
  tam_intro2_base integer NOT NULL DEFAULT 0,
  tam_intro2_high integer NOT NULL DEFAULT 0,
  tam_intermediate1_low integer NOT NULL DEFAULT 0,
  tam_intermediate1_base integer NOT NULL DEFAULT 0,
  tam_intermediate1_high integer NOT NULL DEFAULT 0,
  tam_intermediate2_low integer NOT NULL DEFAULT 0,
  tam_intermediate2_base integer NOT NULL DEFAULT 0,
  tam_intermediate2_high integer NOT NULL DEFAULT 0,
  tam_total_low integer NOT NULL DEFAULT 0,
  tam_total_base integer NOT NULL DEFAULT 0,
  tam_total_high integer NOT NULL DEFAULT 0,
  tam_score integer NOT NULL DEFAULT 0,
  tam_tier text NOT NULL DEFAULT 'unknown'
    CHECK (tam_tier IN ('very_high','high','medium','low','unknown')),
  assumptions_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  raw_source_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ai_summary text,
  tam_notes text,
  manual_intro1_estimate integer,
  manual_intro2_estimate integer,
  manual_intermediate1_estimate integer,
  manual_intermediate2_estimate integer,
  manual_notes text,
  estimated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS campus_tam_estimates_campus_unique
  ON public.campus_tam_estimates(campus_id);
CREATE INDEX IF NOT EXISTS campus_tam_estimates_tier_idx
  ON public.campus_tam_estimates(tam_tier);
CREATE INDEX IF NOT EXISTS campus_tam_estimates_score_idx
  ON public.campus_tam_estimates(tam_score DESC);

ALTER TABLE public.campus_tam_estimates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view tam estimates"
  ON public.campus_tam_estimates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert tam estimates"
  ON public.campus_tam_estimates FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update tam estimates"
  ON public.campus_tam_estimates FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete tam estimates"
  ON public.campus_tam_estimates FOR DELETE TO authenticated USING (true);

CREATE TRIGGER update_campus_tam_estimates_updated_at
  BEFORE UPDATE ON public.campus_tam_estimates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.campus_intelligence
  ADD COLUMN IF NOT EXISTS tam_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tam_tier text NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS tam_total_base integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tam_confidence_label text NOT NULL DEFAULT 'unknown';