CREATE TABLE IF NOT EXISTS public.content_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content_type text NOT NULL CHECK (content_type IN ('CEQ','short_video','free_explainer','worksheet','social_clip')),
  course_id uuid NULL,
  chapter_id uuid NULL,
  topic text NULL,
  source_reddit_post_id uuid NULL,
  source_permalink text NULL,
  student_pain_point text NULL,
  content_angle text NULL,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  notes text NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','in_progress','done','cancelled')),
  created_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.content_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin manage content_tasks"
  ON public.content_tasks FOR ALL
  USING (auth.jwt()->>'email' = 'lee@surviveaccounting.com')
  WITH CHECK (auth.jwt()->>'email' = 'lee@surviveaccounting.com');

CREATE TRIGGER content_tasks_updated_at
  BEFORE UPDATE ON public.content_tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_content_tasks_source_reddit ON public.content_tasks(source_reddit_post_id);
CREATE INDEX IF NOT EXISTS idx_content_tasks_status ON public.content_tasks(status);