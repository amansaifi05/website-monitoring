-- Drop email_type check constraint
ALTER TABLE notification_queue DROP CONSTRAINT IF EXISTS notification_queue_email_type_check;

-- Drop monitor_id NOT NULL constraint
ALTER TABLE notification_queue ALTER COLUMN monitor_id DROP NOT NULL;

-- Add subject and body columns
ALTER TABLE notification_queue ADD COLUMN IF NOT EXISTS subject TEXT;
ALTER TABLE notification_queue ADD COLUMN IF NOT EXISTS body TEXT;
