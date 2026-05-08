
CREATE TABLE IF NOT EXISTS public.access_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  access_period_key text NOT NULL UNIQUE,
  label text NOT NULL,
  short_label text,
  valid_from timestamptz NOT NULL,
  valid_until timestamptz NOT NULL,
  default_price_cents integer DEFAULT 0,
  sort_order integer DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.access_periods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Access periods are publicly readable"
  ON public.access_periods FOR SELECT USING (true);

CREATE POLICY "Authenticated users can manage access periods"
  ON public.access_periods FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

CREATE TRIGGER update_access_periods_updated_at
  BEFORE UPDATE ON public.access_periods
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.access_periods (access_period_key, label, short_label, valid_from, valid_until, default_price_cents, sort_order)
VALUES
  ('beta_summer_2026', 'Beta Access Through July 31', 'Beta Summer 2026', '2026-05-08 00:00:00-05', '2026-07-31 23:59:59-05', 0, 10),
  ('fall_2026', 'Fall 2026 Semester Pass', 'Fall 2026', '2026-08-01 00:00:00-05', '2026-12-31 23:59:59-06', 12500, 20),
  ('spring_2027', 'Spring 2027 Semester Pass', 'Spring 2027', '2027-01-01 00:00:00-06', '2027-05-31 23:59:59-05', 12500, 30),
  ('summer_2027', 'Summer 2027 Pass', 'Summer 2027', '2027-06-01 00:00:00-05', '2027-07-31 23:59:59-05', 9900, 40)
ON CONFLICT (access_period_key) DO NOTHING;
