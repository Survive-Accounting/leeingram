CREATE POLICY "Lee can update campuses" ON public.campuses FOR UPDATE USING (public.is_lee()) WITH CHECK (public.is_lee());
CREATE POLICY "Lee can insert campuses" ON public.campuses FOR INSERT WITH CHECK (public.is_lee());
CREATE POLICY "Lee can delete campuses" ON public.campuses FOR DELETE USING (public.is_lee());