-- RMP professor signals table (internal, opportunity scoring)
CREATE TABLE public.campus_professor_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id uuid NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'ratemyprofessor',
  source_school_id text,
  source_school_url text,
  department_filter text DEFAULT 'Accounting',
  professor_count integer NOT NULL DEFAULT 0,
  avg_overall_rating numeric,
  avg_num_ratings numeric,
  low_rating_count integer NOT NULL DEFAULT 0,
  high_rating_count integer NOT NULL DEFAULT 0,
  raw_summary_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  match_confidence integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'not_started',
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX campus_professor_signals_campus_source_idx
  ON public.campus_professor_signals(campus_id, source);

ALTER TABLE public.campus_professor_signals ENABLE ROW LEVEL SECURITY;

-- Internal-only: only authenticated staff (admins) can read/write.
-- Mirrors campus_signals pattern. Public never sees this.
CREATE POLICY "Authenticated can view campus_professor_signals"
  ON public.campus_professor_signals FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Authenticated can insert campus_professor_signals"
  ON public.campus_professor_signals FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated can update campus_professor_signals"
  ON public.campus_professor_signals FOR UPDATE
  TO authenticated USING (true);

CREATE POLICY "Authenticated can delete campus_professor_signals"
  ON public.campus_professor_signals FOR DELETE
  TO authenticated USING (true);

CREATE TRIGGER trg_campus_professor_signals_updated
  BEFORE UPDATE ON public.campus_professor_signals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
