-- password_reset_tokens: stores hashed reset tokens (never raw)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT        NOT NULL UNIQUE,   -- SHA256(rawToken) hex
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_address  TEXT,
  user_agent  TEXT
);

CREATE INDEX IF NOT EXISTS idx_prt_token_hash ON password_reset_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_prt_user_id    ON password_reset_tokens(user_id);

-- password_reset_audit_log: immutable audit trail
CREATE TABLE IF NOT EXISTS password_reset_audit_log (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID,       -- nullable: unknown emails still get logged
  event       TEXT        NOT NULL,
  ip_address  TEXT,
  user_agent  TEXT,
  meta        TEXT,       -- optional extra context (e.g. "token expired")
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_user_id  ON password_reset_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_event    ON password_reset_audit_log(event);
