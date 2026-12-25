export type MonitorStatus = 'PENDING' | 'UP' | 'DOWN';

export type Monitor = {
  id: string;
  name: string;
  url: string;
  check_interval: number;
  timeout: number;
  monitoring_region: string;
  tags: string[];
  enabled: boolean;
  current_status: MonitorStatus;
  status?: string;
  http_status_code: number | null;
  response_time_ms: number | null;
  last_checked_at: string | null;
  uptime_percentage: number;
  next_check_at: string;
  created_at: string;
  updated_at: string;
  enable_alerts: boolean;
  alert_email: string;
  response_time_threshold: number;
  recovery_notification: boolean;
  is_slow: boolean;
  slow_response_count: number;
  last_slow_response_at: string | null;
  dns_timeout: number;
  ssl_timeout: number;
  dns_resolved_ip: string | null;
  dns_lookup_time_ms: number | null;
  dns_status: string | null;
  dns_expiration_date: string | null;
  dns_registration_status: string | null;
  dns_days_remaining: number | null;
  ssl_status: string | null;
  ssl_issuer: string | null;
  ssl_valid_until: string | null;
  ssl_days_remaining: number | null;
  ssl_handshake_time_ms: number | null;
  ssl_version: string | null;
  ssl_cipher_suite: string | null;
  http_response_size: number | null;
  http_redirect_count: number | null;
  http_final_url: string | null;
  failure_reason: string | null;
  failure_category: string | null;
  failure_code: string | null;
  failure_details: string | null;
  suggested_action: string | null;
  health_score: number;
  last_notification_sent_at: string | null;
  last_notification_type: string | null;
  last_state_change_at: string | null;
  consecutive_failures: number;
  consecutive_successes: number;
  notification_cooldown_minutes: number;
  next_reminder_at: string | null;
  reminder_interval_minutes: number;
  last_recovery_notification_at: string | null;
  alert_preset?: string;
};

export type MonitorPayload = {
  name: string;
  url: string;
  check_interval: number;
  timeout: number;
  monitoring_region: string;
  tags: string[];
  enabled: boolean;
  enable_alerts: boolean;
  alert_email: string;
  response_time_threshold: number;
  recovery_notification: boolean;
  dns_timeout: number;
  ssl_timeout: number;
  notification_cooldown_minutes: number;
  reminder_interval_minutes: number;
  alert_preset?: string;
};

export type DashboardStats = {
  total_monitors: number;
  enabled_monitors: number;
  up_monitors: number;
  down_monitors: number;
  pending_monitors: number;
  average_uptime: number;
  average_response_ms: number;
  max_concurrent_checks: number;
};

export type ActivityItem = {
  id: string;
  monitor_id: string;
  monitor_name: string;
  url: string;
  status: 'UP' | 'DOWN';
  http_status_code: number | null;
  response_time_ms: number;
  error_message?: string;
  checked_at: string;
  dns_resolved_ip?: string | null;
  dns_lookup_time_ms?: number | null;
  dns_status?: string | null;
  ssl_status?: string | null;
  ssl_issuer?: string | null;
  ssl_valid_until?: string | null;
  ssl_days_remaining?: number | null;
  ssl_handshake_time_ms?: number | null;
  ssl_version?: string | null;
  ssl_cipher_suite?: string | null;
  http_response_size?: number | null;
  http_redirect_count?: number | null;
  http_final_url?: string | null;
  failure_reason?: string | null;
  failure_category?: string | null;
  failure_code?: string | null;
  failure_details?: string | null;
  suggested_action?: string | null;
  health_score?: number;
};

export type PaginatedActivityResponse = {
  items: ActivityItem[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  success_rate: number;
  avg_latency: number;
  total_failures: number;
};

export type Incident = { id: string; monitor_id: string; monitor_name: string; url: string; status: 'OPEN' | 'RESOLVED'; started_at: string; resolved_at?: string; error_message?: string; alert_sent: boolean };

export type AppSettings = {
  max_concurrent_checks: number;
};

export type Recipient = {
  id: string;
  email: string;
  created_at: string;
};

export type EmailHistoryItem = {
  id: string;
  monitor_id: string;
  monitor_name: string;
  url: string;
  recipient: string;
  email_type: 'DOWN' | 'RECOVERY' | 'INVITATION' | 'TEST';
  status: 'PENDING' | 'SENT' | 'FAILED';
  retry_count: number;
  error_message?: string;
  created_at: string;
  sent_at?: string;
  incident_start?: string;
  incident_end?: string;
};

export type NotificationSettings = {
  smtp_host: string;
  smtp_port: number;
  smtp_username: string;
  smtp_password: string;
  smtp_from_email: string;
  smtp_from_name: string;
  email_notifications_enabled: boolean;
  send_down_alerts: boolean;
  send_recovery_alerts: boolean;
  cooldown_minutes: number;
  consecutive_failure_threshold: number;
  retry_count: number;
};

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
export type UserStatus = 'INVITED' | 'ACTIVE' | 'DISABLED';

export type User = {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
};
