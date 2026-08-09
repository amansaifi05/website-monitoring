CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')),
  status TEXT NOT NULL CHECK (status IN ('INVITED', 'ACTIVE', 'DISABLED')),
  invite_token TEXT UNIQUE,
  invite_token_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed Super Admin
INSERT INTO users(email, password_hash, role, status)
VALUES ('jkrobstar@gmail.com', '$2a$10$baOAUTpBMuynX6A2hz76reBqscNe/0GPj10EUi9a81uFXOo5vDw3O', 'SUPER_ADMIN', 'ACTIVE')
ON CONFLICT (email) DO NOTHING;
