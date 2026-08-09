-- Add DNS Expiration Tracking Columns to monitors table
ALTER TABLE monitors
ADD COLUMN IF NOT EXISTS dns_expiration_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS dns_registration_status TEXT DEFAULT 'Unknown',
ADD COLUMN IF NOT EXISTS dns_days_remaining INTEGER,
ADD COLUMN IF NOT EXISTS last_dns_notification_at TIMESTAMPTZ;
