
ALTER TABLE public.outreach_email_templates
  ADD COLUMN IF NOT EXISTS variant text NOT NULL DEFAULT 'default';

ALTER TABLE public.outreach_email_templates
  DROP CONSTRAINT IF EXISTS outreach_email_templates_variant_check;
ALTER TABLE public.outreach_email_templates
  ADD CONSTRAINT outreach_email_templates_variant_check
  CHECK (variant IN ('default','phd','intro1_only','intro2_only','intermediate1_only','intermediate2_only'));

-- Replace per-kind active uniqueness with per-(kind, variant) uniqueness
DROP INDEX IF EXISTS public.outreach_one_active_template_per_kind;
CREATE UNIQUE INDEX IF NOT EXISTS outreach_one_active_template_per_kind_variant
  ON public.outreach_email_templates (kind, variant) WHERE is_active = true;
