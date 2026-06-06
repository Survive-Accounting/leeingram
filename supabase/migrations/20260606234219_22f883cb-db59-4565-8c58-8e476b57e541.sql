CREATE TABLE public.ceq_teaching_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  block_type text NOT NULL CHECK (block_type IN ('journal_entry','t_account','formula','concept','real_world','common_mistake')),
  title text,
  body text NOT NULL,
  source_asset_id uuid REFERENCES public.teaching_assets(id) ON DELETE SET NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ceq_teaching_blocks TO authenticated;
GRANT ALL ON public.ceq_teaching_blocks TO service_role;

ALTER TABLE public.ceq_teaching_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage teaching blocks"
ON public.ceq_teaching_blocks
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE INDEX idx_ceq_teaching_blocks_chapter_type ON public.ceq_teaching_blocks(chapter_id, block_type);

CREATE TRIGGER update_ceq_teaching_blocks_updated_at
BEFORE UPDATE ON public.ceq_teaching_blocks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();