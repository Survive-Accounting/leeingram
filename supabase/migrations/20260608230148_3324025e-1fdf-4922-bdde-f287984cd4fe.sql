ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS course_family_status_json jsonb NOT NULL DEFAULT '{}'::jsonb;