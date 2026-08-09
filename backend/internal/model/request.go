package model

type CheckRequest struct {
	URL string `json:"url" binding:"required"`
}

type MonitorRequest struct {
	Name                  string   `json:"name" binding:"required"`
	URL                   string   `json:"url" binding:"required"`
	CheckInterval         int      `json:"check_interval" binding:"required"`
	Timeout               int      `json:"timeout" binding:"required"`
	MonitoringRegion      string   `json:"monitoring_region" binding:"required"`
	Tags                  []string `json:"tags"`
	Enabled               *bool    `json:"enabled"`
	EnableAlerts          *bool    `json:"enable_alerts"`
	AlertEmail            string   `json:"alert_email"`
	ResponseTimeThreshold int      `json:"response_time_threshold"`
	RecoveryNotification  *bool    `json:"recovery_notification"`
	DNSTimeout            int      `json:"dns_timeout"`
	SSLTimeout            int      `json:"ssl_timeout"`
	NotificationCooldownMins int      `json:"notification_cooldown_minutes"`
	ReminderIntervalMins     int      `json:"reminder_interval_minutes"`
	AlertPreset              string   `json:"alert_preset"`
}

type SettingsRequest struct {
	MaxConcurrentChecks int `json:"max_concurrent_checks" binding:"required"`
}

