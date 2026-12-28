-- Read-only checks for the external database's SQL Editor. No grants or policies are changed.
-- Each existing private table should have row_security_enabled = true.
SELECT n.nspname AS schema_name, c.relname AS table_name,
       c.relrowsecurity AS row_security_enabled, c.relforcerowsecurity AS force_row_security
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r','p')
  AND c.relname IN ('orders','payment_settings','user_roles','subscribers','page_views',
                   'profiles','saved_interiors','favorites','contact_messages','deletion_requests','notification_settings')
ORDER BY c.relname;

-- Review who may read and write each table. Owner checks must use auth.uid(); admin checks must use has_role.
SELECT tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('orders','payment_settings','user_roles','subscribers','page_views',
                    'profiles','saved_interiors','favorites','contact_messages','deletion_requests','notification_settings')
ORDER BY tablename, policyname;
