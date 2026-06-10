
INSERT INTO public.va_accounts (user_id, full_name, email, role, account_status)
VALUES (
  '040cb9be-0c16-4bbc-82ec-0069967b9af6',
  'Lee Ingram',
  'lee@surviveaccounting.com',
  'lee_admin',
  'active'
)
ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, full_name = EXCLUDED.full_name, account_status = 'active';
