-- Alter monitors table to add slow response tracking fields
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS is_slow BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS slow_response_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS last_slow_response_at TIMESTAMPTZ;

-- Create slow_response_events table to log all threshold breaches
CREATE TABLE IF NOT EXISTS slow_response_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  monitor_id UUID NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
  response_time_ms INTEGER NOT NULL,
  threshold_ms INTEGER NOT NULL,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notification_sent BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_slow_response_events_monitor ON slow_response_events(monitor_id, checked_at DESC);
