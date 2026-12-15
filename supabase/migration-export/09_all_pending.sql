-- ЕДИНЫЙ ФАЙЛ: всё, чего сейчас не хватает во внешней базе (заменяет 05, 06, 07 и 08).
-- Как выполнить: SQL Editor → New query → вставить ВЕСЬ этот файл → Run. Повторный запуск безопасен.
-- Не копируйте строки EOF или команды терминала.

-- Отдельно создать закрытое хранилище artworks через Storage API:
-- node scripts/setup-storage.mjs (секрет только в EXTERNAL_SUPABASE_SECRET_KEY).
-- SQL не создаёт хранилище; этот файл задаёт права доступа к фото.

-- ===== 05_profiles_interiors.sql =====
-- Выполнить целиком в SQL Editor вашей внешней базы после 01–03.
-- Только SQL: не копировать строки EOF или команды терминала.
BEGIN;
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (length(full_name) <= 100),
  phone text NOT NULL DEFAULT '' CHECK (length(phone) <= 30),
  city text NOT NULL DEFAULT '' CHECK (length(city) <= 100),
  postal_code text NOT NULL DEFAULT '' CHECK (length(postal_code) <= 20),
  address text NOT NULL DEFAULT '' CHECK (length(address) <= 500),
  avatar_url text NOT NULL DEFAULT '' CHECK (length(avatar_url) <= 4000)
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own profile" ON public.profiles;
CREATE POLICY "Own profile" ON public.profiles FOR ALL TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE TABLE IF NOT EXISTS public.saved_interiors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL DEFAULT '' CHECK (length(title) <= 200),
  photo_path text NOT NULL CHECK (length(photo_path) <= 500),
  reference_cm numeric NOT NULL CHECK (reference_cm > 0 AND reference_cm <= 10000),
  ax numeric NOT NULL CHECK (ax BETWEEN 0 AND 1), ay numeric NOT NULL CHECK (ay BETWEEN 0 AND 1),
  bx numeric NOT NULL CHECK (bx BETWEEN 0 AND 1), by numeric NOT NULL CHECK (by BETWEEN 0 AND 1),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_interiors TO authenticated;
GRANT ALL ON public.saved_interiors TO service_role;
ALTER TABLE public.saved_interiors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own interiors" ON public.saved_interiors;
CREATE POLICY "Own interiors" ON public.saved_interiors FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND photo_path LIKE 'users/' || auth.uid()::text || '/%');
-- Private visitor photos are never included in public artwork-file policies.
DROP POLICY IF EXISTS "Anyone reads artwork files" ON storage.objects;
CREATE POLICY "Anyone reads artwork files" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'artworks' AND name NOT LIKE 'users/%');
DROP POLICY IF EXISTS "Own room photos" ON storage.objects;
CREATE POLICY "Own room photos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'artworks' AND (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text);
DROP POLICY IF EXISTS "Upload own room photos" ON storage.objects;
CREATE POLICY "Upload own room photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'artworks' AND (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text);
DROP POLICY IF EXISTS "Delete own room photos" ON storage.objects;
CREATE POLICY "Delete own room photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'artworks' AND (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text);
COMMIT;

-- ===== 06_contact_purchase.sql =====
-- Входящие сообщения, новости и заявки без регистрации. Выполнить после 05.
BEGIN;
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  contact text NOT NULL CHECK (length(contact) BETWEEN 3 AND 150),
  topic text NOT NULL DEFAULT '' CHECK (length(topic) <= 200),
  message text NOT NULL CHECK (length(message) BETWEEN 1 AND 1500),
  is_read boolean NOT NULL DEFAULT false
);
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read messages" ON public.contact_messages;
CREATE POLICY "Admins read messages" ON public.contact_messages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins update messages" ON public.contact_messages;
CREATE POLICY "Admins update messages" ON public.contact_messages FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE OR REPLACE FUNCTION public.submit_contact(_name text, _contact text, _message text, _topic text DEFAULT '') RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result uuid;
BEGIN
  IF _name IS NULL OR length(trim(_name)) NOT BETWEEN 1 AND 100 OR _contact IS NULL OR length(trim(_contact)) NOT BETWEEN 3 AND 150 OR _message IS NULL OR length(trim(_message)) NOT BETWEEN 1 AND 1500 OR length(coalesce(_topic,'')) > 200 THEN RAISE EXCEPTION 'Invalid contact fields'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('contact:' || lower(trim(_contact))));
  IF EXISTS (SELECT 1 FROM public.contact_messages WHERE lower(contact) = lower(trim(_contact)) AND created_at > now() - interval '1 minute') THEN RAISE EXCEPTION 'Please wait before sending again'; END IF;
  INSERT INTO public.contact_messages(name, contact, message, topic) VALUES(trim(_name), trim(_contact), trim(_message), coalesce(_topic,'')) RETURNING id INTO result;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.submit_contact(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_contact(text,text,text,text) TO anon, authenticated;

ALTER TABLE public.news ADD COLUMN IF NOT EXISTS link_url text NOT NULL DEFAULT '';
INSERT INTO public.news(id, kind, title_ru, title_en, body_ru, body_en, image_url, published, link_url)
VALUES('728d64c9-1c40-4da4-9aa5-b8a6fd92633b', 'other', 'Картина в вашем интерьере', 'Art in your own interior', 'Примерьте картину в гостиной, столовой или на фотографии своей комнаты. Укажите ширину стены или размер знакомого объекта, чтобы сопоставить масштаб. Избранные работы и свои интерьеры можно сохранить в личном кабинете.', 'Preview paintings in a living room, dining room or a photo of your own room. Calibrate using a known wall width or object dimension.', '', true, '/instructions') ON CONFLICT(id) DO NOTHING;

ALTER TABLE public.orders ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS contact_method text NOT NULL DEFAULT 'phone';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS messenger text NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_city text NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_address text NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS postal_code text NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
CREATE OR REPLACE FUNCTION public.submit_purchase_request(_artwork_id text, _name text, _phone text, _email text, _company text DEFAULT '', _contact_method text DEFAULT 'phone', _messenger text DEFAULT '', _city text DEFAULT '', _address text DEFAULT '', _postal_code text DEFAULT '', _comment text DEFAULT '') RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE work public.artworks%ROWTYPE; result uuid; amount_value integer;
BEGIN
  IF _artwork_id IS NULL OR length(_artwork_id) NOT BETWEEN 1 AND 80 OR _name IS NULL OR length(trim(_name)) NOT BETWEEN 1 AND 100 OR _phone IS NULL OR length(trim(_phone)) NOT BETWEEN 5 AND 30 OR _email IS NULL OR length(_email)>255 OR _email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR _contact_method NOT IN ('phone','email','telegram','whatsapp') OR length(coalesce(_company,''))>200 OR length(coalesce(_messenger,''))>100 OR length(coalesce(_city,''))>100 OR length(coalesce(_address,''))>500 OR length(coalesce(_postal_code,''))>20 OR length(coalesce(_comment,''))>1000 OR (_contact_method='telegram' AND trim(coalesce(_messenger,''))='') THEN RAISE EXCEPTION 'Invalid purchase fields'; END IF;
  SELECT * INTO work FROM public.artworks WHERE id=_artwork_id AND NOT hidden;
  IF NOT FOUND OR work.catalogue_only OR work.source_availability IS NOT NULL THEN RAISE EXCEPTION 'Artwork not available'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('purchase:' || lower(trim(_email))));
  IF EXISTS(SELECT 1 FROM public.orders WHERE lower(customer_email)=lower(trim(_email)) AND created_at > now()-interval '1 minute') THEN RAISE EXCEPTION 'Please wait before sending again'; END IF;
  SELECT price INTO amount_value FROM public.artwork_prices WHERE artwork_id=_artwork_id;
  INSERT INTO public.orders(user_id,artwork_id,artwork_title,method,status,amount,customer_name,customer_phone,customer_email,company,comment,contact_method,messenger,delivery_city,delivery_address,postal_code)
  VALUES(auth.uid(),work.id,work.title_ru,'invoice','new',amount_value,trim(_name),trim(_phone),lower(trim(_email)),coalesce(_company,''),coalesce(_comment,''),_contact_method,coalesce(_messenger,''),coalesce(_city,''),coalesce(_address,''),coalesce(_postal_code,'')) RETURNING id INTO result;
  -- Never create an account for a guest or overwrite an existing owner's saved profile.
  IF auth.uid() IS NOT NULL THEN
    INSERT INTO public.profiles(id,full_name,phone,city,postal_code,address) VALUES(auth.uid(),trim(_name),trim(_phone),coalesce(_city,''),coalesce(_postal_code,''),coalesce(_address,'')) ON CONFLICT(id) DO NOTHING;
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.submit_purchase_request(text,text,text,text,text,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_purchase_request(text,text,text,text,text,text,text,text,text,text,text) TO anon, authenticated;
COMMIT;

-- ===== 07_notification_settings.sql =====
-- Подготовка настроек. Само сохранение адресов не включает отправку.
BEGIN;
CREATE TABLE IF NOT EXISTS public.notification_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id=1),
  sender_email text NOT NULL DEFAULT '' CHECK (length(sender_email)<=255),
  telegram_chat_id text NOT NULL DEFAULT '' CHECK (length(telegram_chat_id)<=100)
);
GRANT SELECT, UPDATE ON public.notification_settings TO authenticated;
GRANT ALL ON public.notification_settings TO service_role;
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read notification settings" ON public.notification_settings;
CREATE POLICY "Admins read notification settings" ON public.notification_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
DROP POLICY IF EXISTS "Admins update notification settings" ON public.notification_settings;
CREATE POLICY "Admins update notification settings" ON public.notification_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.notification_settings(id) VALUES(1) ON CONFLICT(id) DO NOTHING;
COMMIT;

-- ===== 08_consent_deletion.sql =====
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

-- Обновить описание таблиц для сайта сразу, без ожидания.
NOTIFY pgrst, 'reload schema';
