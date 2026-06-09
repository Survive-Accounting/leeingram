
ALTER TABLE public.outreach_va_campus_assignments
  ADD COLUMN IF NOT EXISTS assigned_for_date date,
  ADD COLUMN IF NOT EXISTS notes text;

-- Swap uniqueness: same campus can be re-assigned on different dates
ALTER TABLE public.outreach_va_campus_assignments
  DROP CONSTRAINT IF EXISTS outreach_va_campus_assignments_va_account_id_campus_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS outreach_va_campus_assignments_va_campus_date_uidx
  ON public.outreach_va_campus_assignments (va_account_id, campus_id, assigned_for_date);

CREATE INDEX IF NOT EXISTS outreach_va_campus_assignments_va_date_idx
  ON public.outreach_va_campus_assignments (va_account_id, assigned_for_date);
