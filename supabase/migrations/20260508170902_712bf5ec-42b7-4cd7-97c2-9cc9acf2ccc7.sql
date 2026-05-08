CREATE TABLE public.campus_intelligence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id uuid NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,

  -- Core identity
  institution_name text,
  campus_name text,
  source_raw_name text,
  source_raw_location text,

  -- Location
  city text,
  state text,
  country text,
  country_code text,
  region text,
  market_region text,

  -- Institution metadata
  institution_type text DEFAULT 'unknown'
    CHECK (institution_type IN ('university','community_college','college','polytechnic','technical','system','unknown')),
  international boolean NOT NULL DEFAULT false,

  -- Adoption
  adoption_tracks jsonb NOT NULL DEFAULT '[]'::jsonb,
  adoption_sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  adoption_count_total integer NOT NULL DEFAULT 0,
  adoption_count_intro integer NOT NULL DEFAULT 0,
  adoption_count_intermediate integer NOT NULL DEFAULT 0,
  adoption_rank_intro integer,
  adoption_rank_intermediate integer,
  source_raw_rank integer,
  source_raw_count integer,

  -- Scoring
  priority_score integer NOT NULL DEFAULT 0,
  priority_tier text NOT NULL DEFAULT 'tier_4'
    CHECK (priority_tier IN ('tier_1','tier_2','tier_3','tier_4')),
  market_priority text NOT NULL DEFAULT 'low'
    CHECK (market_priority IN ('low','medium','high','strategic')),

  -- Signals
  reddit_mentions integer NOT NULL DEFAULT 0,
  reddit_accounting_mentions integer NOT NULL DEFAULT 0,
  reddit_confidence integer NOT NULL DEFAULT 0,
  existing_signup_count integer NOT NULL DEFAULT 0,
  existing_paid_signup_count integer NOT NULL DEFAULT 0,
  greek_presence_score integer NOT NULL DEFAULT 0,
  bap_presence_score integer NOT NULL DEFAULT 0,
  outreach_readiness_score integer NOT NULL DEFAULT 0,
  professor_signal_score integer NOT NULL DEFAULT 0,
  social_signal_score integer NOT NULL DEFAULT 0,
  conversion_signal_score integer NOT NULL DEFAULT 0,

  -- Outreach
  outreach_status text NOT NULL DEFAULT 'not_started'
    CHECK (outreach_status IN ('not_started','research_needed','professor_lead_found','bap_lead_found','greek_leads_needed','ready_for_manual_outreach','in_campaign','paused')),
  best_contact_type text,
  outreach_notes text,
  warm_connection_notes text,

  -- SEO / Landing
  seo_priority_score integer NOT NULL DEFAULT 0,
  landing_page_priority_score integer NOT NULL DEFAULT 0,
  content_priority_score integer NOT NULL DEFAULT 0,

  -- Internal flags
  is_high_value_market boolean NOT NULL DEFAULT false,
  is_target_market boolean NOT NULL DEFAULT true,
  is_international_experimental boolean NOT NULL DEFAULT false,

  -- AI + raw
  ai_summary text,
  ai_opportunity_notes text,
  ai_risk_notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  raw_source_json jsonb NOT NULL DEFAULT '{}'::jsonb,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX campus_intelligence_campus_id_uidx ON public.campus_intelligence(campus_id);
CREATE INDEX campus_intelligence_priority_score_idx ON public.campus_intelligence(priority_score DESC);
CREATE INDEX campus_intelligence_priority_tier_idx ON public.campus_intelligence(priority_tier);
CREATE INDEX campus_intelligence_market_priority_idx ON public.campus_intelligence(market_priority);
CREATE INDEX campus_intelligence_country_code_idx ON public.campus_intelligence(country_code);
CREATE INDEX campus_intelligence_international_idx ON public.campus_intelligence(international);
CREATE INDEX campus_intelligence_outreach_status_idx ON public.campus_intelligence(outreach_status);

ALTER TABLE public.campus_intelligence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view campus_intelligence"
  ON public.campus_intelligence FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert campus_intelligence"
  ON public.campus_intelligence FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update campus_intelligence"
  ON public.campus_intelligence FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete campus_intelligence"
  ON public.campus_intelligence FOR DELETE TO authenticated USING (true);

CREATE TRIGGER trg_campus_intelligence_updated
  BEFORE UPDATE ON public.campus_intelligence
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Deterministic scoring engine (server-side option for batch recompute)
CREATE OR REPLACE FUNCTION public.recompute_campus_intelligence_score(p_id uuid)
RETURNS TABLE(score integer, tier text, market text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  s int := 0;
  t text := 'tier_4';
  m text := 'low';
BEGIN
  SELECT * INTO r FROM campus_intelligence WHERE id = p_id;
  IF NOT FOUND THEN RETURN; END IF;

  -- Adoption (caps prevent runaway)
  s := s + LEAST(r.adoption_count_intro, 50) * 4;
  s := s + LEAST(r.adoption_count_intermediate, 50) * 6;
  IF r.adoption_count_intro > 0 AND r.adoption_count_intermediate > 0 THEN
    s := s + 100;
  END IF;

  -- Geography
  IF NOT r.international THEN s := s + 50; END IF;
  IF r.country_code IN ('US','CA') THEN s := s + 30; END IF;

  -- Institution type
  s := s + CASE r.institution_type
    WHEN 'university' THEN 60
    WHEN 'polytechnic' THEN 50
    WHEN 'college' THEN 40
    WHEN 'system' THEN 30
    WHEN 'community_college' THEN 25
    WHEN 'technical' THEN 20
    ELSE 0 END;

  -- Signals
  s := s + LEAST(r.reddit_accounting_mentions, 50) * 2;
  s := s + LEAST(r.reddit_mentions, 100);
  s := s + LEAST(r.existing_signup_count * 5, 200);
  s := s + LEAST(r.existing_paid_signup_count * 10, 300);
  s := s + LEAST(r.bap_presence_score, 50);
  s := s + LEAST(r.greek_presence_score, 30);
  s := s + LEAST(r.professor_signal_score, 50);
  s := s + LEAST(r.social_signal_score, 50);
  s := s + LEAST(r.conversion_signal_score, 100);
  s := s + LEAST(r.outreach_readiness_score, 50);

  t := CASE
    WHEN s >= 600 THEN 'tier_1'
    WHEN s >= 400 THEN 'tier_2'
    WHEN s >= 200 THEN 'tier_3'
    ELSE 'tier_4' END;

  m := CASE
    WHEN s >= 700 OR r.is_high_value_market THEN 'strategic'
    WHEN s >= 450 THEN 'high'
    WHEN s >= 250 THEN 'medium'
    ELSE 'low' END;

  UPDATE campus_intelligence
     SET priority_score = s, priority_tier = t, market_priority = m
   WHERE id = p_id;

  score := s; tier := t; market := m;
  RETURN NEXT;
END;
$$;
