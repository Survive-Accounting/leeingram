CREATE TABLE public.exam_questions_waitlist (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'landing_common_exam_questions',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_exam_questions_waitlist_email ON public.exam_questions_waitlist (email);

GRANT INSERT ON public.exam_questions_waitlist TO anon;
GRANT INSERT ON public.exam_questions_waitlist TO authenticated;
GRANT ALL ON public.exam_questions_waitlist TO service_role;

ALTER TABLE public.exam_questions_waitlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can join waitlist"
  ON public.exam_questions_waitlist
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
