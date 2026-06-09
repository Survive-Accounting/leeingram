
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS ipeds_unitid integer,
  ADD COLUMN IF NOT EXISTS total_enrollment integer,
  ADD COLUMN IF NOT EXISTS undergrad_enrollment integer,
  ADD COLUMN IF NOT EXISTS enrollment_source text,
  ADD COLUMN IF NOT EXISTS enrollment_source_year text,
  ADD COLUMN IF NOT EXISTS enrollment_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS scorecard_school_name text,
  ADD COLUMN IF NOT EXISTS tuition_source text;

CREATE INDEX IF NOT EXISTS idx_campuses_ipeds_unitid ON public.campuses(ipeds_unitid);
