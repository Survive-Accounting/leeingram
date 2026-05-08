CREATE TABLE public.dashboard_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  title text NOT NULL,
  body text,
  severity text NOT NULL DEFAULT 'info',
  link_url text,
  source_table text,
  source_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_dashboard_notifications_unread ON public.dashboard_notifications (is_read, created_at DESC);
CREATE INDEX idx_dashboard_notifications_kind ON public.dashboard_notifications (kind, created_at DESC);
CREATE UNIQUE INDEX uq_dashboard_notifications_source ON public.dashboard_notifications (source_table, source_id, kind) WHERE source_id IS NOT NULL;

ALTER TABLE public.dashboard_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage dashboard_notifications"
  ON public.dashboard_notifications
  FOR ALL
  USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['lee@surviveaccounting.com'::text, 'leeingram01@gmail.com'::text])))
  WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['lee@surviveaccounting.com'::text, 'leeingram01@gmail.com'::text])));