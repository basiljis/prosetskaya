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
