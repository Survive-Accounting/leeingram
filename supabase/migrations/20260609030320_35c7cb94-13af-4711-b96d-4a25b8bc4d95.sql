
-- helper: is current auth user Lee?
CREATE OR REPLACE FUNCTION public.is_lee()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT lower(coalesce((auth.jwt() ->> 'email'), '')) IN (
    'lee@survivestudios.com', 'lee@surviveaccounting.com'
  );
$$;

-- assignments
CREATE TABLE IF NOT EXISTS public.outreach_va_campus_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  va_account_id uuid NOT NULL REFERENCES public.va_accounts(id) ON DELETE CASCADE,
  campus_id uuid NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  assigned_by_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (va_account_id, campus_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.outreach_va_campus_assignments TO authenticated;
GRANT ALL ON public.outreach_va_campus_assignments TO service_role;

ALTER TABLE public.outreach_va_campus_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lee manages all assignments"
ON public.outreach_va_campus_assignments
FOR ALL
TO authenticated
USING (public.is_lee())
WITH CHECK (public.is_lee());

CREATE POLICY "VAs can view their own assignments"
ON public.outreach_va_campus_assignments
FOR SELECT
TO authenticated
USING (
  va_account_id IN (
    SELECT id FROM public.va_accounts WHERE user_id = auth.uid()
  )
);

-- Add campus_id to outreach_leads
ALTER TABLE public.outreach_leads
  ADD COLUMN IF NOT EXISTS campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS outreach_leads_campus_idx ON public.outreach_leads(campus_id);
