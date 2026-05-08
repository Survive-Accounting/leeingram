
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS adoption_tracks jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS adoption_sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS adoption_count_total integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS adoption_count_intro integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS adoption_count_intermediate integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS adoption_rank_intro integer,
  ADD COLUMN IF NOT EXISTS adoption_rank_intermediate integer,
  ADD COLUMN IF NOT EXISTS market_priority text NOT NULL DEFAULT 'low',
  ADD COLUMN IF NOT EXISTS priority_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS priority_tier text NOT NULL DEFAULT 'tier_4',
  ADD COLUMN IF NOT EXISTS institution_type text,
  ADD COLUMN IF NOT EXISTS international boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS country_code text,
  ADD COLUMN IF NOT EXISTS region text;

CREATE INDEX IF NOT EXISTS idx_campuses_priority_score ON public.campuses(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_campuses_priority_tier ON public.campuses(priority_tier);
CREATE INDEX IF NOT EXISTS idx_campuses_institution_type ON public.campuses(institution_type);
CREATE INDEX IF NOT EXISTS idx_campuses_international ON public.campuses(international);

CREATE TABLE IF NOT EXISTS public.campus_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id uuid NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  signal_type text NOT NULL,
  signal_source text,
  signal_value numeric,
  confidence_score integer DEFAULT 50,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campus_signals_campus ON public.campus_signals(campus_id);
CREATE INDEX IF NOT EXISTS idx_campus_signals_type ON public.campus_signals(signal_type);

ALTER TABLE public.campus_signals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Campus signals are publicly readable"
  ON public.campus_signals FOR SELECT USING (true);

CREATE POLICY "Authenticated users can manage campus signals"
  ON public.campus_signals FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- Scoring function: weighted from adoption counts + latest signals + flags.
CREATE OR REPLACE FUNCTION public.recompute_campus_priority(p_campus_id uuid)
RETURNS TABLE(score integer, tier text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_intro int := 0;
  v_inter int := 0;
  v_total int := 0;
  v_intl boolean := false;
  v_inst text;
  v_reddit numeric := 0;
  v_signups numeric := 0;
  v_greek numeric := 0;
  v_bap numeric := 0;
  v_score int := 0;
  v_tier text := 'tier_4';
BEGIN
  SELECT adoption_count_intro, adoption_count_intermediate, adoption_count_total,
         international, institution_type
    INTO v_intro, v_inter, v_total, v_intl, v_inst
    FROM campuses WHERE id = p_campus_id;

  -- Latest signal value per type
  SELECT COALESCE(MAX(signal_value), 0) INTO v_reddit
    FROM campus_signals WHERE campus_id = p_campus_id
      AND signal_type IN ('reddit_mentions', 'reddit_accounting_mentions');

  SELECT COALESCE(MAX(signal_value), 0) INTO v_signups
    FROM campus_signals WHERE campus_id = p_campus_id AND signal_type = 'existing_signups';

  SELECT COALESCE(MAX(signal_value), 0) INTO v_greek
    FROM campus_signals WHERE campus_id = p_campus_id AND signal_type = 'greek_presence';

  SELECT COALESCE(MAX(signal_value), 0) INTO v_bap
    FROM campus_signals WHERE campus_id = p_campus_id AND signal_type = 'bap_presence';

  -- Weights
  v_score := v_score + LEAST(v_intro, 50) * 4;          -- max 200
  v_score := v_score + LEAST(v_inter, 50) * 6;          -- max 300
  IF v_intro > 0 AND v_inter > 0 THEN
    v_score := v_score + 100;                            -- both tracks bonus
  END IF;

  IF NOT v_intl THEN v_score := v_score + 50; END IF;   -- US bonus

  v_score := v_score + CASE v_inst
    WHEN 'university' THEN 60
    WHEN 'polytechnic' THEN 50
    WHEN 'college' THEN 40
    WHEN 'community_college' THEN 25
    WHEN 'technical' THEN 20
    WHEN 'system' THEN 30
    ELSE 0 END;

  v_score := v_score + LEAST(v_reddit::int, 100);       -- max 100
  v_score := v_score + LEAST(v_signups::int * 5, 200);  -- max 200
  v_score := v_score + LEAST(v_greek::int, 30);
  v_score := v_score + LEAST(v_bap::int * 10, 50);

  v_tier := CASE
    WHEN v_score >= 600 THEN 'tier_1'
    WHEN v_score >= 400 THEN 'tier_2'
    WHEN v_score >= 200 THEN 'tier_3'
    ELSE 'tier_4' END;

  UPDATE campuses
     SET priority_score = v_score,
         priority_tier = v_tier
   WHERE id = p_campus_id;

  score := v_score;
  tier := v_tier;
  RETURN NEXT;
END;
$$;
