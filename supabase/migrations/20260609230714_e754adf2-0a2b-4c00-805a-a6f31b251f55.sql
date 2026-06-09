
-- Campus-level assignment fields
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS assigned_to text,
  ADD COLUMN IF NOT EXISTS assignment_batch text,
  ADD COLUMN IF NOT EXISTS assignment_status text NOT NULL DEFAULT 'not_assigned',
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS assignment_notes text;

CREATE INDEX IF NOT EXISTS idx_campuses_assignment_status ON public.campuses(assignment_status);
CREATE INDEX IF NOT EXISTS idx_campuses_assignment_batch ON public.campuses(assignment_batch);
CREATE INDEX IF NOT EXISTS idx_campuses_assigned_to ON public.campuses(assigned_to);

-- Saved views table
CREATE TABLE IF NOT EXISTS public.outreach_saved_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  name text NOT NULL,
  filters jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_shared boolean NOT NULL DEFAULT false,
  is_builtin boolean NOT NULL DEFAULT false,
  builtin_key text,
  sort_order int NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.outreach_saved_views TO authenticated;
GRANT ALL ON public.outreach_saved_views TO service_role;

ALTER TABLE public.outreach_saved_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read shared or own views"
  ON public.outreach_saved_views FOR SELECT
  TO authenticated
  USING (is_shared = true OR user_id = auth.uid());

CREATE POLICY "Insert own views"
  ON public.outreach_saved_views FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_lee());

CREATE POLICY "Update own views or Lee any"
  ON public.outreach_saved_views FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_lee())
  WITH CHECK (user_id = auth.uid() OR public.is_lee());

CREATE POLICY "Delete own views or Lee any"
  ON public.outreach_saved_views FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_lee());

CREATE TRIGGER trg_outreach_saved_views_updated_at
  BEFORE UPDATE ON public.outreach_saved_views
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed built-in shared views
INSERT INTO public.outreach_saved_views (name, filters, is_shared, is_builtin, builtin_key, sort_order)
VALUES
  ('Test Batch',
   '{"assignmentBatch":"Test Batch"}'::jsonb,
   true, true, 'test_batch', 10),
  ('High Tuition Campuses',
   '{"minTuition":40000}'::jsonb,
   true, true, 'high_tuition', 20),
  ('SEC Campuses',
   '{"secOnly":true}'::jsonb,
   true, true, 'sec', 30),
  ('Unassigned High-Priority Campuses',
   '{"assignment":"unassigned","campusStatuses":["approved","ready_for_outreach"]}'::jsonb,
   true, true, 'unassigned_priority', 40)
ON CONFLICT DO NOTHING;
