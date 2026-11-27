ALTER TABLE public.posts
    ALTER COLUMN user_id SET NOT NULL;

REVOKE ALL ON TABLE public.posts FROM anon;
REVOKE ALL ON TABLE public.posts FROM authenticated;
GRANT SELECT, INSERT ON TABLE public.posts TO authenticated;
GRANT ALL ON TABLE public.posts TO service_role;

DROP POLICY IF EXISTS "Users can read their own posts" ON public.posts;
CREATE POLICY "Users can read their own posts"
    ON public.posts
    FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create their own posts" ON public.posts;
CREATE POLICY "Users can create their own posts"
    ON public.posts
    FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);
