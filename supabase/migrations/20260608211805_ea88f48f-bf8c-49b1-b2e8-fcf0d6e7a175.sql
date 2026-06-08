
CREATE TABLE public.session_prep_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  school text,
  course text,
  appointment_at timestamptz,
  notes text,
  file_paths text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.session_prep_submissions TO anon, authenticated;
GRANT ALL ON public.session_prep_submissions TO service_role;

ALTER TABLE public.session_prep_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit session prep"
  ON public.session_prep_submissions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
