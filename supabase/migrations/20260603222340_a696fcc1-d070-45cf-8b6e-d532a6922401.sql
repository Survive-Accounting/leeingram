CREATE TABLE public.teaching_asset_ceq_part_focus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teaching_asset_id uuid NOT NULL REFERENCES public.teaching_assets(id) ON DELETE CASCADE,
  part_index int NOT NULL,
  part_label text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teaching_asset_id, part_index)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.teaching_asset_ceq_part_focus TO authenticated;
GRANT ALL ON public.teaching_asset_ceq_part_focus TO service_role;

ALTER TABLE public.teaching_asset_ceq_part_focus ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read part focus"
  ON public.teaching_asset_ceq_part_focus FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Authenticated can insert part focus"
  ON public.teaching_asset_ceq_part_focus FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated can update part focus"
  ON public.teaching_asset_ceq_part_focus FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated can delete part focus"
  ON public.teaching_asset_ceq_part_focus FOR DELETE
  TO authenticated USING (true);

CREATE INDEX idx_part_focus_asset ON public.teaching_asset_ceq_part_focus(teaching_asset_id);
CREATE TRIGGER trg_part_focus_updated_at
  BEFORE UPDATE ON public.teaching_asset_ceq_part_focus
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();