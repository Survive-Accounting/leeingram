
-- 1. Templates: add kind + per-kind active uniqueness
ALTER TABLE public.outreach_email_templates
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'initial';

ALTER TABLE public.outreach_email_templates
  DROP CONSTRAINT IF EXISTS outreach_email_templates_kind_check;
ALTER TABLE public.outreach_email_templates
  ADD CONSTRAINT outreach_email_templates_kind_check
  CHECK (kind IN ('initial','follow_up_1','follow_up_2','follow_up_3'));

DROP INDEX IF EXISTS public.outreach_one_active_template;
CREATE UNIQUE INDEX IF NOT EXISTS outreach_one_active_template_per_kind
  ON public.outreach_email_templates (kind) WHERE is_active = true;

-- Backfill: any existing rows are 'initial' (default already handles it).

-- 2. Lead columns
ALTER TABLE public.outreach_leads
  ADD COLUMN IF NOT EXISTS follow_up_3_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS sequence_stopped_at timestamptz,
  ADD COLUMN IF NOT EXISTS sequence_stopped_reason text;

-- 3. Trigger: stop sequence on reply/bounce/complaint
CREATE OR REPLACE FUNCTION public.outreach_stop_sequence_on_terminal()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.sequence_stopped_at IS NULL THEN
    IF NEW.replied_at IS NOT NULL AND (OLD.replied_at IS NULL) THEN
      NEW.sequence_stopped_at := now();
      NEW.sequence_stopped_reason := 'replied';
    ELSIF NEW.bounced_at IS NOT NULL AND (OLD.bounced_at IS NULL) THEN
      NEW.sequence_stopped_at := now();
      NEW.sequence_stopped_reason := 'bounced';
    ELSIF NEW.complained_at IS NOT NULL AND (OLD.complained_at IS NULL) THEN
      NEW.sequence_stopped_at := now();
      NEW.sequence_stopped_reason := 'complained';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS outreach_leads_stop_sequence ON public.outreach_leads;
CREATE TRIGGER outreach_leads_stop_sequence
BEFORE UPDATE ON public.outreach_leads
FOR EACH ROW EXECUTE FUNCTION public.outreach_stop_sequence_on_terminal();

-- 4. Seed default follow-up templates (only if none exist for that kind)
INSERT INTO public.outreach_email_templates (name, kind, subject, body, is_locked, is_active)
SELECT 'Follow-up 1 (7 days)', 'follow_up_1',
       'Re: Free accounting study tools for your students',
$body$Hi [First Name],

Just bumping this in case it slipped past — I built [SurviveAccounting.com] as a free study companion for your students, and I'd love your read on it.

No catch. If it's useful, share it. If not, no worries.

— Lee
$body$, false, true
WHERE NOT EXISTS (SELECT 1 FROM public.outreach_email_templates WHERE kind = 'follow_up_1');

INSERT INTO public.outreach_email_templates (name, kind, subject, body, is_locked, is_active)
SELECT 'Follow-up 2 (14 days)', 'follow_up_2',
       'Quick favor — 2 min look?',
$body$Hi [First Name],

Last bump from me before I let it rest. Would you take 2 minutes to look at [SurviveAccounting.com] and tell me if it'd help your students this semester?

If it's not for you, I won't ask again.

— Lee
$body$, false, true
WHERE NOT EXISTS (SELECT 1 FROM public.outreach_email_templates WHERE kind = 'follow_up_2');

INSERT INTO public.outreach_email_templates (name, kind, subject, body, is_locked, is_active)
SELECT 'Follow-up 3 (21 days, final)', 'follow_up_3',
       'Closing the loop',
$body$Hi [First Name],

Closing the loop on this one — I won't email again. If [SurviveAccounting.com] would ever be useful for your students, my inbox is always open.

Thanks for your time,
Lee
$body$, false, true
WHERE NOT EXISTS (SELECT 1 FROM public.outreach_email_templates WHERE kind = 'follow_up_3');
