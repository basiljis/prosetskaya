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
