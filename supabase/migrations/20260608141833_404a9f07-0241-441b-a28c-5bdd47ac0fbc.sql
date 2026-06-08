-- Leads
CREATE TABLE public.professor_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university text NOT NULL,
  landing_page_url text,
  contact_name text,
  department text,
  position text,
  email text NOT NULL,
  status text NOT NULL DEFAULT 'not_sent'
    CHECK (status IN ('not_sent','sent','replied','interested','not_interested')),
  notes text,

  last_message_id text,
  email_sent_at timestamptz,
  follow_up_1_sent_at timestamptz,
  follow_up_2_sent_at timestamptz,

  delivered_at timestamptz,
  first_opened_at timestamptz,
  first_clicked_at timestamptz,
  bounced_at timestamptz,
  complained_at timestamptz,

  opens_count int NOT NULL DEFAULT 0,
  clicks_count int NOT NULL DEFAULT 0,
  replies_count int NOT NULL DEFAULT 0,
  waitlist_signups_count int NOT NULL DEFAULT 0,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.professor_leads TO authenticated;
GRANT ALL ON public.professor_leads TO service_role;

ALTER TABLE public.professor_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated staff can read leads"
  ON public.professor_leads FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated staff can insert leads"
  ON public.professor_leads FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated staff can update leads"
  ON public.professor_leads FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated staff can delete leads"
  ON public.professor_leads FOR DELETE TO authenticated USING (true);

CREATE INDEX professor_leads_status_idx ON public.professor_leads(status);
CREATE INDEX professor_leads_email_idx ON public.professor_leads(lower(email));
CREATE INDEX professor_leads_last_message_id_idx ON public.professor_leads(last_message_id);

CREATE TRIGGER professor_leads_updated_at
  BEFORE UPDATE ON public.professor_leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Events
CREATE TABLE public.professor_email_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES public.professor_leads(id) ON DELETE CASCADE,
  message_id text,
  event_type text NOT NULL,
  payload jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.professor_email_events TO authenticated;
GRANT ALL ON public.professor_email_events TO service_role;

ALTER TABLE public.professor_email_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated staff can read email events"
  ON public.professor_email_events FOR SELECT TO authenticated USING (true);

CREATE INDEX professor_email_events_lead_id_idx ON public.professor_email_events(lead_id);
CREATE INDEX professor_email_events_message_id_idx ON public.professor_email_events(message_id);