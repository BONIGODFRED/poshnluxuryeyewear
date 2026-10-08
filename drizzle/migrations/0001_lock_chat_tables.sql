DROP POLICY IF EXISTS "Visitors manage their own threads" ON public.chat_threads;
DROP POLICY IF EXISTS "Visitors manage their own messages" ON public.chat_messages;
REVOKE ALL ON public.chat_threads FROM anon;
REVOKE ALL ON public.chat_messages FROM anon;
GRANT ALL ON public.chat_threads TO service_role;
GRANT ALL ON public.chat_messages TO service_role;
CREATE POLICY "Admins view threads" ON public.chat_threads FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins view messages" ON public.chat_messages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));