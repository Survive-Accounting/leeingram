
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS best_contact_type text,
  ADD COLUMN IF NOT EXISTS warm_connection_notes text,
  ADD COLUMN IF NOT EXISTS outreach_notes text,
  ADD COLUMN IF NOT EXISTS last_outreach_at timestamptz,
  ADD COLUMN IF NOT EXISTS next_action text;

CREATE INDEX IF NOT EXISTS idx_campuses_outreach_status ON public.campuses(outreach_status);
