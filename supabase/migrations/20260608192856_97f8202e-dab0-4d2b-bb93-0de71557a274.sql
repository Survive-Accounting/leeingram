ALTER TABLE public.campus_landing_pages
  ADD COLUMN IF NOT EXISTS use_school_colors boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS color_review_status text NOT NULL DEFAULT 'pending'
    CHECK (color_review_status IN ('pending','approved','rejected')),
  ADD COLUMN IF NOT EXISTS fallback_to_default_colors boolean NOT NULL DEFAULT true;