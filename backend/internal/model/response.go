package model

import "time"

type CheckResponse struct {
	Website      string `json:"website"`
	Status       string `json:"status"`
	StatusCode   int    `json:"statusCode"`
	ResponseTime string `json:"responseTime"`
	CheckedAt    string `json:"checkedAt"`
	Error        string `json:"error,omitempty"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}

type Monitor struct {
	ID                    string     `json:"id"`
	Name                  string     `json:"name"`
	URL                   string     `json:"url"`
	CheckInterval         int        `json:"check_interval"`
	Timeout               int        `json:"timeout"`
	MonitoringRegion      string     `json:"monitoring_region"`
	Tags                  []string   `json:"tags"`
	Enabled               bool       `json:"enabled"`
	CurrentStatus         string     `json:"current_status"`
	Status                string     `json:"status"` // Alias of CurrentStatus for API compatibility
	HTTPStatusCode        *int       `json:"http_status_code"`
	ResponseTimeMS        *int       `json:"response_time_ms"`
	LastCheckedAt         *time.Time `json:"last_checked_at"`
	UptimePercentage      float64    `json:"uptime_percentage"`
	NextCheckAt           time.Time  `json:"next_check_at"`
	CreatedAt             time.Time  `json:"created_at"`
	UpdatedAt             time.Time  `json:"updated_at"`
	EnableAlerts          bool       `json:"enable_alerts"`
	AlertEmail            string     `json:"alert_email"`
	ResponseTimeThreshold int        `json:"response_time_threshold"`
	RecoveryNotification  bool       `json:"recovery_notification"`
	IsSlow                bool       `json:"is_slow"`
	SlowResponseCount     int        `json:"slow_response_count"`
	LastSlowResponseAt    *time.Time `json:"last_slow_response_at"`
	DNSTimeout            int        `json:"dns_timeout"`
	SSLTimeout            int        `json:"ssl_timeout"`
	DNSResolvedIP         *string    `json:"dns_resolved_ip"`
	DNSLookupTimeMS       *int       `json:"dns_lookup_time_ms"`
	DNSStatus             *string    `json:"dns_status"`
	SSLStatus             *string    `json:"ssl_status"`
	SSLIssuer             *string    `json:"ssl_issuer"`
	SSLValidUntil         *time.Time `json:"ssl_valid_until"`
	SSLDaysRemaining      *int       `json:"ssl_days_remaining"`
	SSLHandshakeTimeMS    *int       `json:"ssl_handshake_time_ms"`
	SSLVersion            *string    `json:"ssl_version"`
	SSLCipherSuite        *string    `json:"ssl_cipher_suite"`
	HTTPResponseSize      *int       `json:"http_response_size"`
	HTTPRedirectCount     *int       `json:"http_redirect_count"`
	HTTPFinalURL          *string    `json:"http_final_url"`
	FailureReason         *string    `json:"failure_reason"`
	FailureCategory       *string    `json:"failure_category"`
	FailureCode           *string    `json:"failure_code"`
	FailureDetails        *string    `json:"failure_details"`
	SuggestedAction       *string    `json:"suggested_action"`
	HealthScore           int        `json:"health_score"`
	LastNotificationSentAt     *time.Time `json:"last_notification_sent_at"`
	LastNotificationType       *string    `json:"last_notification_type"`
	LastStateChangeAt          *time.Time `json:"last_state_change_at"`
	ConsecutiveFailures        int        `json:"consecutive_failures"`
	ConsecutiveSuccesses       int        `json:"consecutive_successes"`
	NotificationCooldownMins   int        `json:"notification_cooldown_minutes"`
	NextReminderAt             *time.Time `json:"next_reminder_at"`
	ReminderIntervalMins       int        `json:"reminder_interval_minutes"`
	LastRecoveryNotificationAt *time.Time `json:"last_recovery_notification_at"`
	AlertLevel                 string     `json:"alert_level"`
	DNSExpirationDate          *time.Time `json:"dns_expiration_date"`
	DNSRegistrationStatus      *string    `json:"dns_registration_status"`
	DNSDaysRemaining           *int       `json:"dns_days_remaining"`
	LastDNSNotificationAt      *time.Time `json:"last_dns_notification_at"`
	AlertPreset                string     `json:"alert_preset"`
}

type DashboardStats struct {
	TotalMonitors       int     `json:"total_monitors"`
	EnabledMonitors     int     `json:"enabled_monitors"`
	UpMonitors          int     `json:"up_monitors"`
	DownMonitors        int     `json:"down_monitors"`
	PendingMonitors     int     `json:"pending_monitors"`
	AverageUptime       float64 `json:"average_uptime"`
	AverageResponseMS   float64 `json:"average_response_ms"`
	MaxConcurrentChecks int     `json:"max_concurrent_checks"`
}

type ActivityItem struct {
	ID                 string     `json:"id"`
	MonitorID          string     `json:"monitor_id"`
	MonitorName        string     `json:"monitor_name"`
	URL                string     `json:"url"`
	Status             string     `json:"status"`
	HTTPStatusCode     *int       `json:"http_status_code"`
	ResponseTimeMS     int        `json:"response_time_ms"`
	ErrorMessage       string     `json:"error_message,omitempty"`
	CheckedAt          time.Time  `json:"checked_at"`
	DNSResolvedIP      *string    `json:"dns_resolved_ip,omitempty"`
	DNSLookupTimeMS    *int       `json:"dns_lookup_time_ms,omitempty"`
	DNSStatus          *string    `json:"dns_status,omitempty"`
	SSLStatus          *string    `json:"ssl_status,omitempty"`
	SSLIssuer          *string    `json:"ssl_issuer,omitempty"`
	SSLValidUntil      *time.Time `json:"ssl_valid_until,omitempty"`
	SSLDaysRemaining   *int       `json:"ssl_days_remaining,omitempty"`
	SSLHandshakeTimeMS *int       `json:"ssl_handshake_time_ms,omitempty"`
	SSLVersion         *string    `json:"ssl_version,omitempty"`
	SSLCipherSuite     *string    `json:"ssl_cipher_suite,omitempty"`
	HTTPResponseSize   *int       `json:"http_response_size,omitempty"`
	HTTPRedirectCount  *int       `json:"http_redirect_count,omitempty"`
	HTTPFinalURL       *string    `json:"http_final_url,omitempty"`
	FailureReason      *string    `json:"failure_reason,omitempty"`
	FailureCategory    *string    `json:"failure_category,omitempty"`
	FailureCode        *string    `json:"failure_code,omitempty"`
	FailureDetails     *string    `json:"failure_details,omitempty"`
	SuggestedAction    *string    `json:"suggested_action,omitempty"`
	HealthScore        int        `json:"health_score"`
}

type AppSettings struct {
	MaxConcurrentChecks int `json:"max_concurrent_checks"`
}

type Recipient struct {
	ID        string    `json:"id"`
	Email     string    `json:"email"`
	CreatedAt time.Time `json:"created_at"`
}

type EmailHistoryItem struct {
	ID            string     `json:"id"`
	MonitorID     string     `json:"monitor_id"`
	MonitorName   string     `json:"monitor_name"`
	URL           string     `json:"url"`
	Recipient     string     `json:"recipient"`
	EmailType     string     `json:"email_type"`
	Status        string     `json:"status"`
	RetryCount    int        `json:"retry_count"`
	ErrorMessage  string     `json:"error_message,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
	SentAt        *time.Time `json:"sent_at,omitempty"`
	IncidentStart *time.Time `json:"incident_start,omitempty"`
	IncidentEnd   *time.Time `json:"incident_end,omitempty"`
	Subject       string     `json:"subject,omitempty"`
	Body          string     `json:"body,omitempty"`
}

type NotificationSettings struct {
	SMTPHost                    string `json:"smtp_host"`
	SMTPPort                    int    `json:"smtp_port"`
	SMTPUsername                string `json:"smtp_username"`
	SMTPPassword                string `json:"smtp_password"`
	SMTPFromEmail               string `json:"smtp_from_email"`
	SMTPFromName                string `json:"smtp_from_name"`
	EmailNotificationsEnabled   bool   `json:"email_notifications_enabled"`
	SendDownAlerts              bool   `json:"send_down_alerts"`
	SendRecoveryAlerts          bool   `json:"send_recovery_alerts"`
	CooldownMinutes             int    `json:"cooldown_minutes"`
	ConsecutiveFailureThreshold int    `json:"consecutive_failure_threshold"`
	RetryCount                  int    `json:"retry_count"`
	FrontendURL                 string `json:"frontend_url"`
}

type Incident struct {
	ID           string     `json:"id"`
	MonitorID    string     `json:"monitor_id"`
	Status       string     `json:"status"`
	StartedAt    time.Time  `json:"started_at"`
	ResolvedAt   *time.Time `json:"resolved_at,omitempty"`
	ErrorMessage string     `json:"error_message,omitempty"`
	AlertSent    bool       `json:"alert_sent"`
}

type PaginatedActivityResponse struct {
	Items         []ActivityItem `json:"items"`
	Total         int            `json:"total"`
	Page          int            `json:"page"`
	PerPage       int            `json:"per_page"`
	TotalPages    int            `json:"total_pages"`
	SuccessRate   float64        `json:"success_rate"`
	AvgLatency    int            `json:"avg_latency"`
	TotalFailures int            `json:"total_failures"`
}


