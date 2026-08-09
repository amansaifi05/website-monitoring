-- Alter monitors table to add alert preset column
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS alert_preset TEXT NOT NULL DEFAULT 'default' CHECK (alert_preset IN ('default', 'critical', 'business', 'development'));
