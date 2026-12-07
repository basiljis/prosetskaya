-- Согласия на рассылку и запросы удаления. Выполнить после 05–07.
BEGIN;
ALTER TABLE public.subscribers ADD COLUMN IF NOT EXISTS consent_at timestamptz;
ALTER TABLE public.subscribers ADD COLUMN IF NOT EXISTS consent_version text;
CREATE OR REPLACE FUNCTION public.subscribe_with_consent(_email text,_lang text,_consent boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF _consent IS DISTINCT FROM true OR _email IS NULL OR length(_email)>255 OR _email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN RAISE EXCEPTION 'Invalid consent'; END IF;
 INSERT INTO public.subscribers(email,lang,subscribed,consent_at,consent_version) VALUES(lower(trim(_email)),CASE WHEN _lang='en' THEN 'en' ELSE 'ru' END,true,now(),'2026-12-07')
 ON CONFLICT(email) DO UPDATE SET subscribed=true,consent_at=now(),consent_version='2026-12-07',updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.subscribe_with_consent(text,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.subscribe_with_consent(text,text,boolean) TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.set_my_subscription(_on boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e text:=lower(auth.jwt()->>'email');
BEGIN
 IF auth.uid() IS NULL OR e IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
 INSERT INTO public.subscribers(email,subscribed,consent_at,consent_version) VALUES(e,_on,CASE WHEN _on THEN now() ELSE NULL END,CASE WHEN _on THEN '2026-12-07' ELSE NULL END)
 ON CONFLICT(email) DO UPDATE SET subscribed=_on,consent_at=CASE WHEN _on THEN now() ELSE public.subscribers.consent_at END,consent_version=CASE WHEN _on THEN '2026-12-07' ELSE public.subscribers.consent_version END,updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.set_my_subscription(boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.set_my_subscription(boolean) TO authenticated;
CREATE TABLE IF NOT EXISTS public.deletion_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN('pending','completed')), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE ON public.deletion_requests TO authenticated;
GRANT ALL ON public.deletion_requests TO service_role;
ALTER TABLE public.deletion_requests ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS deletion_request_pending ON public.deletion_requests(user_id) WHERE status='pending';
DROP POLICY IF EXISTS "Own or admin deletion requests" ON public.deletion_requests;
CREATE POLICY "Own or admin deletion requests" ON public.deletion_requests FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
DROP POLICY IF EXISTS "Request own deletion" ON public.deletion_requests;
CREATE POLICY "Request own deletion" ON public.deletion_requests FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND status='pending');
DROP POLICY IF EXISTS "Admin complete deletion" ON public.deletion_requests;
CREATE POLICY "Admin complete deletion" ON public.deletion_requests FOR UPDATE TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
COMMIT;
