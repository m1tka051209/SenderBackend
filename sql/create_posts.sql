CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'sent', 'failed')),
    scheduled_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    content TEXT NOT NULL
        CHECK (char_length(content) <= 4096),
    channels TEXT[] NOT NULL
        CHECK (
            cardinality(channels) >= 1
            AND channels <@ ARRAY['telegram', 'vk', 'dzen']::TEXT[]
            AND array_position(channels, NULL) IS NULL
        )
);

ALTER TABLE public.posts
    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS posts_user_id_created_at_idx
    ON public.posts (user_id, created_at DESC);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.posts FROM anon, authenticated;
GRANT ALL ON TABLE public.posts TO service_role;

CREATE OR REPLACE FUNCTION public.sender_keepalive()
RETURNS integer
LANGUAGE sql
VOLATILE
PARALLEL SAFE
AS $$
    SELECT 1::integer;
$$;

REVOKE ALL ON FUNCTION public.sender_keepalive() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sender_keepalive() FROM authenticated;
GRANT USAGE ON SCHEMA public TO anon;
GRANT EXECUTE ON FUNCTION public.sender_keepalive() TO anon;
ALTER FUNCTION public.sender_keepalive() SET search_path = '';
