
-- Wipe prior outreach build
DROP TABLE IF EXISTS public.professor_email_events CASCADE;
DROP TABLE IF EXISTS public.professor_leads CASCADE;

-- ============================================================
-- SCHOOLS
-- ============================================================
CREATE TABLE public.outreach_schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_name text NOT NULL,
  slug text NOT NULL UNIQUE,
  course_codes text[] NOT NULL DEFAULT '{}',
  mascot text,
  school_colors text[] NOT NULL DEFAULT '{}',
  landing_page_status text NOT NULL DEFAULT 'needs_review'
    CHECK (landing_page_status IN ('needs_review','approved','needs_edit')),
  waitlist_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outreach_schools TO authenticated;
GRANT SELECT ON public.outreach_schools TO anon;
GRANT ALL ON public.outreach_schools TO service_role;
ALTER TABLE public.outreach_schools ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public can read schools" ON public.outreach_schools FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "auth can write schools" ON public.outreach_schools FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth can update schools" ON public.outreach_schools FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth can delete schools" ON public.outreach_schools FOR DELETE TO authenticated USING (true);

-- ============================================================
-- LEADS
-- ============================================================
CREATE TABLE public.outreach_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.outreach_schools(id) ON DELETE SET NULL,
  email text NOT NULL UNIQUE,
  first_name text,
  last_name text,
  affiliation text,
  department text,
  course_notes text,
  source text,
  status text NOT NULL DEFAULT 'not_sent'
    CHECK (status IN ('not_sent','sent','replied','bounced','complained')),
  notes text,
  last_message_id text,
  sent_at timestamptz,
  delivered_at timestamptz,
  first_opened_at timestamptz,
  first_clicked_at timestamptz,
  bounced_at timestamptz,
  complained_at timestamptz,
  replied_at timestamptz,
  opens_count int NOT NULL DEFAULT 0,
  clicks_count int NOT NULL DEFAULT 0,
  follow_up_1_sent_at timestamptz,
  follow_up_2_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outreach_leads_school_idx ON public.outreach_leads(school_id);
CREATE INDEX outreach_leads_status_idx ON public.outreach_leads(status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outreach_leads TO authenticated;
GRANT ALL ON public.outreach_leads TO service_role;
ALTER TABLE public.outreach_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read leads" ON public.outreach_leads FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert leads" ON public.outreach_leads FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update leads" ON public.outreach_leads FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth delete leads" ON public.outreach_leads FOR DELETE TO authenticated USING (true);

-- ============================================================
-- EMAIL TEMPLATES
-- ============================================================
CREATE TABLE public.outreach_email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  is_locked boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX outreach_one_active_template ON public.outreach_email_templates (is_active) WHERE is_active = true;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outreach_email_templates TO authenticated;
GRANT ALL ON public.outreach_email_templates TO service_role;
ALTER TABLE public.outreach_email_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read templates" ON public.outreach_email_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth write templates" ON public.outreach_email_templates FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update templates" ON public.outreach_email_templates FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth delete templates" ON public.outreach_email_templates FOR DELETE TO authenticated USING (true);

-- ============================================================
-- EMAIL EVENTS LOG
-- ============================================================
CREATE TABLE public.outreach_email_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES public.outreach_leads(id) ON DELETE CASCADE,
  message_id text,
  event_type text NOT NULL,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outreach_email_events_lead_idx ON public.outreach_email_events(lead_id);
CREATE INDEX outreach_email_events_msg_idx ON public.outreach_email_events(message_id);
GRANT SELECT, INSERT ON public.outreach_email_events TO authenticated;
GRANT ALL ON public.outreach_email_events TO service_role;
ALTER TABLE public.outreach_email_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read events" ON public.outreach_email_events FOR SELECT TO authenticated USING (true);

-- ============================================================
-- WAITLIST SIGNUPS (public insert)
-- ============================================================
CREATE TABLE public.outreach_waitlist_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES public.outreach_schools(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  course text,
  need_help_with text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outreach_waitlist_school_idx ON public.outreach_waitlist_signups(school_id);
GRANT SELECT, INSERT ON public.outreach_waitlist_signups TO authenticated;
GRANT INSERT ON public.outreach_waitlist_signups TO anon;
GRANT ALL ON public.outreach_waitlist_signups TO service_role;
ALTER TABLE public.outreach_waitlist_signups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can submit waitlist" ON public.outreach_waitlist_signups FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "auth read waitlist" ON public.outreach_waitlist_signups FOR SELECT TO authenticated USING (true);

-- ============================================================
-- SEND LOG (daily cap)
-- ============================================================
CREATE TABLE public.outreach_send_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_email text NOT NULL,
  lead_id uuid REFERENCES public.outreach_leads(id) ON DELETE SET NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outreach_send_log_sender_day_idx ON public.outreach_send_log(sender_email, sent_at);
GRANT SELECT, INSERT ON public.outreach_send_log TO authenticated;
GRANT ALL ON public.outreach_send_log TO service_role;
ALTER TABLE public.outreach_send_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read send_log" ON public.outreach_send_log FOR SELECT TO authenticated USING (true);

-- ============================================================
-- TRIGGERS
-- ============================================================
CREATE OR REPLACE FUNCTION public.outreach_bump_waitlist_count()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.school_id IS NOT NULL THEN
    UPDATE public.outreach_schools
      SET waitlist_count = waitlist_count + 1,
          updated_at = now()
      WHERE id = NEW.school_id;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER outreach_waitlist_bump
AFTER INSERT ON public.outreach_waitlist_signups
FOR EACH ROW EXECUTE FUNCTION public.outreach_bump_waitlist_count();

CREATE TRIGGER outreach_schools_updated
BEFORE UPDATE ON public.outreach_schools
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER outreach_leads_updated
BEFORE UPDATE ON public.outreach_leads
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER outreach_templates_updated
BEFORE UPDATE ON public.outreach_email_templates
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- SEED DEFAULT TEMPLATE
-- ============================================================
INSERT INTO public.outreach_email_templates (name, subject, body, is_locked, is_active)
VALUES (
  'Default Tutor Recommendation',
  'Tutor recommendation for accounting students',
  E'Hi [First Name],\n\nI provide virtual tutoring and exam-prep support for Introductory and Intermediate Accounting students.\n\nIf a student ever asks you for a tutor recommendation, I''d appreciate you sharing my booking page:\n\n[Booking Link]\n\nThanks,\n\nLee Ingram',
  true,
  true
);
