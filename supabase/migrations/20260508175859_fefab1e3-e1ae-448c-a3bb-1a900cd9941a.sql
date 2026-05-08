
CREATE TABLE public.reddit_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type text NOT NULL CHECK (source_type IN ('subreddit','search_query','campus_subreddit')),
  subreddit_name text,
  search_query text,
  campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  scan_frequency_minutes integer NOT NULL DEFAULT 60,
  last_scanned_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_reddit_sources_active ON public.reddit_sources(is_active, last_scanned_at);
CREATE INDEX idx_reddit_sources_campus ON public.reddit_sources(campus_id);
ALTER TABLE public.reddit_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage reddit_sources" ON public.reddit_sources FOR ALL
  USING ((auth.jwt() ->> 'email') = ANY (ARRAY['lee@surviveaccounting.com','leeingram01@gmail.com']))
  WITH CHECK ((auth.jwt() ->> 'email') = ANY (ARRAY['lee@surviveaccounting.com','leeingram01@gmail.com']));
CREATE TRIGGER trg_reddit_sources_updated BEFORE UPDATE ON public.reddit_sources
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.reddit_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reddit_post_id text UNIQUE NOT NULL,
  subreddit text NOT NULL,
  title text,
  body text,
  permalink text,
  url text,
  author_hash text,
  created_utc timestamptz,
  score integer NOT NULL DEFAULT 0,
  comment_count integer NOT NULL DEFAULT 0,
  matched_keywords jsonb NOT NULL DEFAULT '[]'::jsonb,
  matched_campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL,
  matched_course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  matched_chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  matched_topic text,
  source_type text,
  source_id uuid REFERENCES public.reddit_sources(id) ON DELETE SET NULL,
  raw_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_reddit_posts_subreddit ON public.reddit_posts(subreddit);
CREATE INDEX idx_reddit_posts_created_utc ON public.reddit_posts(created_utc DESC);
CREATE INDEX idx_reddit_posts_campus ON public.reddit_posts(matched_campus_id);
CREATE INDEX idx_reddit_posts_course ON public.reddit_posts(matched_course_id);
ALTER TABLE public.reddit_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage reddit_posts" ON public.reddit_posts FOR ALL
  USING ((auth.jwt() ->> 'email') = ANY (ARRAY['lee@surviveaccounting.com','leeingram01@gmail.com']))
  WITH CHECK ((auth.jwt() ->> 'email') = ANY (ARRAY['lee@surviveaccounting.com','leeingram01@gmail.com']));
CREATE TRIGGER trg_reddit_posts_updated BEFORE UPDATE ON public.reddit_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.reddit_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reddit_post_id uuid NOT NULL REFERENCES public.reddit_posts(id) ON DELETE CASCADE,
  campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  opportunity_type text NOT NULL CHECK (opportunity_type IN (
    'ceq_candidate','short_video_candidate','free_explainer_candidate',
    'reddit_reply_candidate','campus_signal','course_code_signal',
    'textbook_signal','ignore'
  )),
  opportunity_score integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'new' CHECK (status IN (
    'new','saved','make_content','responded','ignored','archived'
  )),
  recommended_action text,
  ai_summary text,
  ai_response_draft text,
  asset_created_url text,
  content_task_id uuid,
  reviewed_by uuid,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_reddit_opp_status ON public.reddit_opportunities(status, opportunity_score DESC);
CREATE INDEX idx_reddit_opp_campus ON public.reddit_opportunities(campus_id);
CREATE INDEX idx_reddit_opp_post ON public.reddit_opportunities(reddit_post_id);
ALTER TABLE public.reddit_opportunities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage reddit_opportunities" ON public.reddit_opportunities FOR ALL
  USING ((auth.jwt() ->> 'email') = ANY (ARRAY['lee@surviveaccounting.com','leeingram01@gmail.com']))
  WITH CHECK ((auth.jwt() ->> 'email') = ANY (ARRAY['lee@surviveaccounting.com','leeingram01@gmail.com']));
CREATE TRIGGER trg_reddit_opp_updated BEFORE UPDATE ON public.reddit_opportunities
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
