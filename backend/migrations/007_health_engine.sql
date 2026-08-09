-- Alter monitors table to add configurable timeouts and health details
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS dns_timeout INTEGER NOT NULL DEFAULT 5;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_timeout INTEGER NOT NULL DEFAULT 5;

ALTER TABLE monitors ADD COLUMN IF NOT EXISTS dns_resolved_ip TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS dns_lookup_time_ms INTEGER;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS dns_status TEXT;

ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_status TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_issuer TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_valid_until TIMESTAMPTZ;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_days_remaining INTEGER;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_handshake_time_ms INTEGER;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_version TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_cipher_suite TEXT;

ALTER TABLE monitors ADD COLUMN IF NOT EXISTS http_response_size INTEGER;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS http_redirect_count INTEGER;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS http_final_url TEXT;

ALTER TABLE monitors ADD COLUMN IF NOT EXISTS failure_reason TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS failure_category TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS failure_code TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS failure_details TEXT;
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS suggested_action TEXT;

ALTER TABLE monitors ADD COLUMN IF NOT EXISTS health_score INTEGER NOT NULL DEFAULT 100;

-- Alter monitor_checks table to add detailed health check snapshots
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS dns_resolved_ip TEXT;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS dns_lookup_time_ms INTEGER;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS dns_status TEXT;

ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS ssl_status TEXT;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS ssl_issuer TEXT;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS ssl_valid_until TIMESTAMPTZ;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS ssl_days_remaining INTEGER;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS ssl_handshake_time_ms INTEGER;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS ssl_version TEXT;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS ssl_cipher_suite TEXT;

ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS http_response_size INTEGER;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS http_redirect_count INTEGER;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS http_final_url TEXT;

ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS failure_reason TEXT;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS failure_category TEXT;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS failure_code TEXT;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS failure_details TEXT;
ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS suggested_action TEXT;

ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS health_score INTEGER NOT NULL DEFAULT 100;
