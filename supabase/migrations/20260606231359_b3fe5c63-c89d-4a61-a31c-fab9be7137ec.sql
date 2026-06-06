CREATE TABLE public.ceq_tutoring_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  storage_path text NOT NULL,
  page_count int,
  ocr_text text,
  ocr_status text NOT NULL DEFAULT 'pending',
  ocr_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ceq_tutoring_notes TO authenticated;
GRANT ALL ON public.ceq_tutoring_notes TO service_role;

ALTER TABLE public.ceq_tutoring_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can manage tutoring notes"
  ON public.ceq_tutoring_notes
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_ceq_tutoring_notes_chapter ON public.ceq_tutoring_notes(chapter_id);

CREATE TRIGGER update_ceq_tutoring_notes_updated_at
  BEFORE UPDATE ON public.ceq_tutoring_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
