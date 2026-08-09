-- Alter monitors table to add email volume reduction fields
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS last_notification_sent_at TIMESTAMPTZ;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS last_notification_type TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS last_state_change_at TIMESTAMPTZ;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS consecutive_failures INTEGER NOT NULL DEFAULT 0;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS consecutive_successes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS notification_cooldown_minutes INTEGER NOT NULL DEFAULT 30;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS next_reminder_at TIMESTAMPTZ;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS reminder_interval_minutes INTEGER NOT NULL DEFAULT 30;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS last_recovery_notification_at TIMESTAMPTZ;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS alert_level TEXT NOT NULL DEFAULT 'HIGH';
