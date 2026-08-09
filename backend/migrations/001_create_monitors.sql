CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  check_interval INTEGER NOT NULL CHECK (check_interval >= 30),
  timeout INTEGER NOT NULL CHECK (timeout >= 1 AND timeout <= 120),
  monitoring_region TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  current_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (current_status IN ('PENDING', 'UP', 'DOWN')),
  http_status_code INTEGER,
  response_time_ms INTEGER,
  last_checked_at TIMESTAMPTZ,
  uptime_percentage NUMERIC(6,3) NOT NULL DEFAULT 0,
  next_check_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitors_enabled_next_check ON monitors(enabled, next_check_at);
CREATE INDEX IF NOT EXISTS idx_monitors_status ON monitors(current_status);
CREATE INDEX IF NOT EXISTS idx_monitors_tags ON monitors USING GIN(tags);

CREATE TABLE IF NOT EXISTS monitor_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  monitor_id UUID NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('UP', 'DOWN')),
  http_status_code INTEGER,
  response_time_ms INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitor_checks_monitor_checked ON monitor_checks(monitor_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_monitor_checks_checked ON monitor_checks(checked_at DESC);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO app_settings(key, value)
VALUES
  ('max_concurrent_checks', '50'),
  ('scheduler_tick_seconds', '5')
ON CONFLICT (key) DO NOTHING;
