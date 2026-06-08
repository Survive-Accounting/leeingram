CREATE TABLE public.campus_landing_pages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  school_name text NOT NULL,
  course_codes text[] NOT NULL DEFAULT '{}',
  mascot text,
  primary_color text,
  secondary_color text,
  booking_link text,
  notes text,
  status text NOT NULL DEFAULT 'needs_review' CHECK (status IN ('needs_review','approved')),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.campus_landing_pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campus_landing_pages TO authenticated;
GRANT ALL ON public.campus_landing_pages TO service_role;

ALTER TABLE public.campus_landing_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read campus landing pages"
  ON public.campus_landing_pages FOR SELECT
  USING (true);

CREATE POLICY "Authenticated can insert campus landing pages"
  ON public.campus_landing_pages FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated can update campus landing pages"
  ON public.campus_landing_pages FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated can delete campus landing pages"
  ON public.campus_landing_pages FOR DELETE
  TO authenticated USING (true);

CREATE TRIGGER update_campus_landing_pages_updated_at
  BEFORE UPDATE ON public.campus_landing_pages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();