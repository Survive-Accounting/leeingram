ALTER TABLE public.campuses ADD COLUMN IF NOT EXISTS is_sec boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS idx_campuses_is_sec ON public.campuses(is_sec) WHERE is_sec = true;