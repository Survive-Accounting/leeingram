ALTER TABLE public.ceq_teaching_blocks
  ADD COLUMN IF NOT EXISTS source_note_id uuid
  REFERENCES public.ceq_tutoring_notes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS ceq_teaching_blocks_source_note_id_idx
  ON public.ceq_teaching_blocks(source_note_id);