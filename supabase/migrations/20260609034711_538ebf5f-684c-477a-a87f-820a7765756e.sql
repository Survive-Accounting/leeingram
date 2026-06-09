
GRANT INSERT ON public.outreach_email_events TO anon;
GRANT INSERT ON public.outreach_email_events TO authenticated;

CREATE POLICY "anon insert landing visit"
  ON public.outreach_email_events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (event_type = 'landing_visit');

ALTER PUBLICATION supabase_realtime ADD TABLE public.outreach_email_events;
