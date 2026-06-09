
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS annual_tuition_in_state_cents bigint,
  ADD COLUMN IF NOT EXISTS annual_tuition_out_state_cents bigint,
  ADD COLUMN IF NOT EXISTS tuition_currency text DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS tuition_source_url text,
  ADD COLUMN IF NOT EXISTS tuition_notes text,
  ADD COLUMN IF NOT EXISTS tuition_estimated_at timestamptz;
