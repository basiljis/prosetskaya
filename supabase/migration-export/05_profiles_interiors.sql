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
