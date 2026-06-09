
CREATE TABLE public.outreach_student_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL,
  campus_slug text,
  school_name text,
  course_code text,
  source text NOT NULL DEFAULT 'campus_landing_pill',
  user_agent text,
  referrer text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX outreach_student_leads_dedupe_idx
  ON public.outreach_student_leads (email, COALESCE(campus_slug, ''), COALESCE(course_code, ''));
CREATE INDEX outreach_student_leads_created_idx
  ON public.outreach_student_leads (created_at DESC);

GRANT SELECT, INSERT ON public.outreach_student_leads TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outreach_student_leads TO authenticated;
GRANT ALL ON public.outreach_student_leads TO service_role;

ALTER TABLE public.outreach_student_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit a student lead"
  ON public.outreach_student_leads FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can read student leads"
  ON public.outreach_student_leads FOR SELECT
  TO authenticated
  USING (true);

CREATE TRIGGER outreach_student_leads_updated_at
  BEFORE UPDATE ON public.outreach_student_leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
