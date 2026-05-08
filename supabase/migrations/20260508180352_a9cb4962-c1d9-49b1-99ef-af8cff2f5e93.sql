
ALTER TABLE public.reddit_posts ALTER COLUMN reddit_post_id DROP NOT NULL;
ALTER TABLE public.reddit_posts DROP CONSTRAINT IF EXISTS reddit_posts_reddit_post_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_reddit_posts_reddit_post_id ON public.reddit_posts(reddit_post_id) WHERE reddit_post_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_reddit_posts_permalink ON public.reddit_posts(permalink) WHERE permalink IS NOT NULL;
ALTER TABLE public.reddit_posts ADD COLUMN IF NOT EXISTS import_source text;
