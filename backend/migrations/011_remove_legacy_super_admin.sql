-- The application bootstrap creates the configured owner account. This removes
-- the legacy repository seed from databases created by older project versions.
UPDATE users
SET role = 'ADMIN', status = 'DISABLED', updated_at = NOW()
WHERE LOWER(email) = 'amanks88824@gmail.com' AND role = 'SUPER_ADMIN';
