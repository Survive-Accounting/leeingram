
-- CEQ tables
CREATE TABLE public.teaching_asset_ceq_flags (
  teaching_asset_id uuid PRIMARY KEY REFERENCES public.teaching_assets(id) ON DELETE CASCADE,
  is_core boolean NOT NULL DEFAULT true,
  marked_by uuid,
  marked_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.teaching_asset_ceq_flags TO authenticated;
GRANT ALL ON public.teaching_asset_ceq_flags TO service_role;
ALTER TABLE public.teaching_asset_ceq_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated full access to ceq flags" ON public.teaching_asset_ceq_flags
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.ceqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teaching_asset_id uuid NOT NULL REFERENCES public.teaching_assets(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  ceq_type text NOT NULL DEFAULT 'short_answer',
  difficulty text NOT NULL DEFAULT 'medium',
  status text NOT NULL DEFAULT 'drafted',
  draft_instruction text NOT NULL DEFAULT '',
  student_prompt text NOT NULL DEFAULT '',
  answer text NOT NULL DEFAULT '',
  explanation text NOT NULL DEFAULT '',
  mc_choices jsonb NOT NULL DEFAULT '[]'::jsonb,
  formula_block text NOT NULL DEFAULT '',
  je_block text NOT NULL DEFAULT '',
  t_account_block text NOT NULL DEFAULT '',
  teaching_script text NOT NULL DEFAULT '',
  common_mistake text NOT NULL DEFAULT '',
  student_explanation text NOT NULL DEFAULT '',
  admin_notes text NOT NULL DEFAULT '',
  include_formula boolean NOT NULL DEFAULT false,
  include_je boolean NOT NULL DEFAULT false,
  include_t_accounts boolean NOT NULL DEFAULT false,
  include_teaching_script boolean NOT NULL DEFAULT true,
  include_common_mistake boolean NOT NULL DEFAULT false,
  include_student_explanation boolean NOT NULL DEFAULT false,
  progressive_reveal boolean NOT NULL DEFAULT false,
  thinking jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ceqs_teaching_asset ON public.ceqs(teaching_asset_id);
CREATE INDEX idx_ceqs_status ON public.ceqs(status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ceqs TO authenticated;
GRANT ALL ON public.ceqs TO service_role;
ALTER TABLE public.ceqs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated full access to ceqs" ON public.ceqs
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER ceqs_set_updated_at
  BEFORE UPDATE ON public.ceqs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
