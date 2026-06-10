CREATE POLICY "Assigned VAs can update their campuses"
ON public.campuses FOR UPDATE
TO authenticated
USING (
  assigned_to IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.va_accounts va
    WHERE va.user_id = auth.uid()
      AND va.account_status = 'active'
      AND lower(public.campuses.assigned_to) = ANY(string_to_array(lower(va.full_name), ' '))
  )
)
WITH CHECK (
  assigned_to IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.va_accounts va
    WHERE va.user_id = auth.uid()
      AND va.account_status = 'active'
      AND lower(public.campuses.assigned_to) = ANY(string_to_array(lower(va.full_name), ' '))
  )
);