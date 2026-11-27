GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.posts TO authenticated;

DROP POLICY IF EXISTS "Users can update their own pending posts" ON public.posts;
CREATE POLICY "Users can update their own pending posts"
    ON public.posts
    FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id AND status = 'pending')
    WITH CHECK ((SELECT auth.uid()) = user_id AND status = 'pending');

DROP POLICY IF EXISTS "Users can delete their own pending posts" ON public.posts;
CREATE POLICY "Users can delete their own pending posts"
    ON public.posts
    FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id AND status = 'pending');
