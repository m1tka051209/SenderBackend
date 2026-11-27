ALTER TABLE public.posts
    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS posts_user_id_created_at_idx
    ON public.posts (user_id, created_at DESC);
