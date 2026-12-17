ALTER POLICY "own or admin read profiles"
ON public.profiles
USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));