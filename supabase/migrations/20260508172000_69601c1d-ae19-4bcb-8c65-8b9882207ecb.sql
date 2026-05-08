
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS institution_name text,
  ADD COLUMN IF NOT EXISTS canonical_name text,
  ADD COLUMN IF NOT EXISTS preview_slug text;

-- Backfill institution_name from name where missing
UPDATE public.campuses
   SET institution_name = name
 WHERE institution_name IS NULL AND name IS NOT NULL;

-- Align country_code default
ALTER TABLE public.campuses ALTER COLUMN country_code SET DEFAULT 'US';
UPDATE public.campuses SET country_code = 'US' WHERE country_code IS NULL;
