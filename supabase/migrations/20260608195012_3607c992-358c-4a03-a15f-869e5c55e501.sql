ALTER TABLE public.outreach_leads
  ADD COLUMN IF NOT EXISTS skip_landing_page boolean NOT NULL DEFAULT false;