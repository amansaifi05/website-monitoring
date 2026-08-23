package repository

import (
	"context"
	"errors"
	"fmt"
	"strconv"
	"time"

	"websage/backend/internal/model"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type MonitorRepository interface {
	Create(ctx context.Context, monitor model.Monitor) (model.Monitor, error)
	List(ctx context.Context) ([]model.Monitor, error)
	GetByID(ctx context.Context, id string) (model.Monitor, error)
	Update(ctx context.Context, id string, monitor model.Monitor) (model.Monitor, error)
	Delete(ctx context.Context, id string) error
	GetDueMonitors(ctx context.Context, limit int) ([]model.Monitor, error)
	RecordCheck(ctx context.Context, monitorID string, h model.HealthResult, checkedAt time.Time, intervalSeconds int) (model.Monitor, error)
	GetLastChecksStatus(ctx context.Context, monitorID string, limit int) ([]string, error)
	GetStats(ctx context.Context) (model.DashboardStats, error)
	GetActivity(ctx context.Context, page, perPage int) (model.PaginatedActivityResponse, error)
	UpdateNotificationStatus(ctx context.Context, id string, lastSentAt *time.Time, lastType *string, nextReminderAt *time.Time, reminderInterval int, lastRecoveryAt *time.Time) error
}

type postgresMonitorRepository struct {
	db *pgxpool.Pool
}

func NewMonitorRepository(db *pgxpool.Pool) MonitorRepository {
	return &postgresMonitorRepository{db: db}
}

func (r *postgresMonitorRepository) Create(ctx context.Context, monitor model.Monitor) (model.Monitor, error) {
	query := `
		INSERT INTO monitors(name, url, check_interval, timeout, monitoring_region, tags, enabled, next_check_at,
			enable_alerts, alert_email, response_time_threshold, recovery_notification, dns_timeout, ssl_timeout,
			notification_cooldown_minutes, reminder_interval_minutes, alert_level, alert_preset)
		VALUES($1, $2, $3, $4, $5, $6, $7, NOW(), $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
		RETURNING id, name, url, check_interval, timeout, monitoring_region, tags, enabled, current_status,
			http_status_code, response_time_ms, last_checked_at, uptime_percentage, next_check_at, created_at, updated_at,
			enable_alerts, alert_email, response_time_threshold, recovery_notification, is_slow, slow_response_count, last_slow_response_at,
			dns_timeout, ssl_timeout, dns_resolved_ip, dns_lookup_time_ms, dns_status,
			ssl_status, ssl_issuer, ssl_valid_until, ssl_days_remaining, ssl_handshake_time_ms, ssl_version, ssl_cipher_suite,
			http_response_size, http_redirect_count, http_final_url,
			failure_reason, failure_category, failure_code, failure_details, suggested_action, health_score,
			last_notification_sent_at, last_notification_type, last_state_change_at, consecutive_failures, consecutive_successes,
			notification_cooldown_minutes, next_reminder_at, reminder_interval_minutes, last_recovery_notification_at, alert_level,
			dns_expiration_date, dns_registration_status, dns_days_remaining, last_dns_notification_at, alert_preset
	`
	dnsTimeout := monitor.DNSTimeout
	if dnsTimeout <= 0 {
		dnsTimeout = 5
	}
	sslTimeout := monitor.SSLTimeout
	if sslTimeout <= 0 {
		sslTimeout = 5
	}
	cooldown := monitor.NotificationCooldownMins
	if cooldown <= 0 {
		cooldown = 30
	}
	reminderInterval := monitor.ReminderIntervalMins
	if reminderInterval <= 0 {
		reminderInterval = 30
	}
	alertLevel := monitor.AlertLevel
	if alertLevel == "" {
		alertLevel = "HIGH"
	}
	row := r.db.QueryRow(ctx, query, monitor.Name, monitor.URL, monitor.CheckInterval, monitor.Timeout, monitor.MonitoringRegion, monitor.Tags, monitor.Enabled, monitor.EnableAlerts, monitor.AlertEmail, monitor.ResponseTimeThreshold, monitor.RecoveryNotification, dnsTimeout, sslTimeout, cooldown, reminderInterval, alertLevel, monitor.AlertPreset)
	created, err := scanMonitor(row)
	if err != nil {
		return model.Monitor{}, mapDBError(err)
	}
	return created, nil
}

func (r *postgresMonitorRepository) List(ctx context.Context) ([]model.Monitor, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id, name, url, check_interval, timeout, monitoring_region, tags, enabled, current_status,
			http_status_code, response_time_ms, last_checked_at, uptime_percentage, next_check_at, created_at, updated_at,
			enable_alerts, alert_email, response_time_threshold, recovery_notification, is_slow, slow_response_count, last_slow_response_at,
			dns_timeout, ssl_timeout, dns_resolved_ip, dns_lookup_time_ms, dns_status,
			ssl_status, ssl_issuer, ssl_valid_until, ssl_days_remaining, ssl_handshake_time_ms, ssl_version, ssl_cipher_suite,
			http_response_size, http_redirect_count, http_final_url,
			failure_reason, failure_category, failure_code, failure_details, suggested_action, health_score,
			last_notification_sent_at, last_notification_type, last_state_change_at, consecutive_failures, consecutive_successes,
			notification_cooldown_minutes, next_reminder_at, reminder_interval_minutes, last_recovery_notification_at, alert_level,
			dns_expiration_date, dns_registration_status, dns_days_remaining, last_dns_notification_at, alert_preset
		FROM monitors
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("list monitors: %w", err)
	}
	defer rows.Close()
	return scanMonitors(rows)
}

func (r *postgresMonitorRepository) GetByID(ctx context.Context, id string) (model.Monitor, error) {
	row := r.db.QueryRow(ctx, `
		SELECT id, name, url, check_interval, timeout, monitoring_region, tags, enabled, current_status,
			http_status_code, response_time_ms, last_checked_at, uptime_percentage, next_check_at, created_at, updated_at,
			enable_alerts, alert_email, response_time_threshold, recovery_notification, is_slow, slow_response_count, last_slow_response_at,
			dns_timeout, ssl_timeout, dns_resolved_ip, dns_lookup_time_ms, dns_status,
			ssl_status, ssl_issuer, ssl_valid_until, ssl_days_remaining, ssl_handshake_time_ms, ssl_version, ssl_cipher_suite,
			http_response_size, http_redirect_count, http_final_url,
			failure_reason, failure_category, failure_code, failure_details, suggested_action, health_score,
			last_notification_sent_at, last_notification_type, last_state_change_at, consecutive_failures, consecutive_successes,
			notification_cooldown_minutes, next_reminder_at, reminder_interval_minutes, last_recovery_notification_at, alert_level,
			dns_expiration_date, dns_registration_status, dns_days_remaining, last_dns_notification_at, alert_preset
		FROM monitors
		WHERE id = $1
	`, id)
	monitor, err := scanMonitor(row)
	if err != nil {
		return model.Monitor{}, mapDBError(err)
	}
	return monitor, nil
}

func (r *postgresMonitorRepository) Update(ctx context.Context, id string, monitor model.Monitor) (model.Monitor, error) {
	dnsTimeout := monitor.DNSTimeout
	if dnsTimeout <= 0 {
		dnsTimeout = 5
	}
	sslTimeout := monitor.SSLTimeout
	if sslTimeout <= 0 {
		sslTimeout = 5
	}
	cooldown := monitor.NotificationCooldownMins
	if cooldown <= 0 {
		cooldown = 30
	}
	reminderInterval := monitor.ReminderIntervalMins
	if reminderInterval <= 0 {
		reminderInterval = 30
	}
	alertLevel := monitor.AlertLevel
	if alertLevel == "" {
		alertLevel = "HIGH"
	}
	row := r.db.QueryRow(ctx, `
		UPDATE monitors
		SET name = $2,
			url = $3,
			check_interval = $4,
			timeout = $5,
			monitoring_region = $6,
			tags = $7,
			enabled = $8,
			next_check_at = CASE WHEN enabled = FALSE AND $8 = TRUE THEN NOW() ELSE next_check_at END,
			enable_alerts = $9,
			alert_email = $10,
			response_time_threshold = $11,
			recovery_notification = $12,
			dns_timeout = $13,
			ssl_timeout = $14,
			notification_cooldown_minutes = $15,
			reminder_interval_minutes = $16,
			alert_level = $17,
			alert_preset = $18,
			updated_at = NOW()
		WHERE id = $1
		RETURNING id, name, url, check_interval, timeout, monitoring_region, tags, enabled, current_status,
			http_status_code, response_time_ms, last_checked_at, uptime_percentage, next_check_at, created_at, updated_at,
			enable_alerts, alert_email, response_time_threshold, recovery_notification, is_slow, slow_response_count, last_slow_response_at,
			dns_timeout, ssl_timeout, dns_resolved_ip, dns_lookup_time_ms, dns_status,
			ssl_status, ssl_issuer, ssl_valid_until, ssl_days_remaining, ssl_handshake_time_ms, ssl_version, ssl_cipher_suite,
			http_response_size, http_redirect_count, http_final_url,
			failure_reason, failure_category, failure_code, failure_details, suggested_action, health_score,
			last_notification_sent_at, last_notification_type, last_state_change_at, consecutive_failures, consecutive_successes,
			notification_cooldown_minutes, next_reminder_at, reminder_interval_minutes, last_recovery_notification_at, alert_level,
			dns_expiration_date, dns_registration_status, dns_days_remaining, last_dns_notification_at, alert_preset
	`, id, monitor.Name, monitor.URL, monitor.CheckInterval, monitor.Timeout, monitor.MonitoringRegion, monitor.Tags, monitor.Enabled, monitor.EnableAlerts, monitor.AlertEmail, monitor.ResponseTimeThreshold, monitor.RecoveryNotification, dnsTimeout, sslTimeout, cooldown, reminderInterval, alertLevel, monitor.AlertPreset)
	updated, err := scanMonitor(row)
	if err != nil {
		return model.Monitor{}, mapDBError(err)
	}
	return updated, nil
}

func (r *postgresMonitorRepository) Delete(ctx context.Context, id string) error {
	tag, err := r.db.Exec(ctx, "DELETE FROM monitors WHERE id = $1", id)
	if err != nil {
		return fmt.Errorf("delete monitor: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return model.ErrNotFound
	}
	return nil
}

func (r *postgresMonitorRepository) GetDueMonitors(ctx context.Context, limit int) ([]model.Monitor, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id, name, url, check_interval, timeout, monitoring_region, tags, enabled, current_status,
			http_status_code, response_time_ms, last_checked_at, uptime_percentage, next_check_at, created_at, updated_at,
			enable_alerts, alert_email, response_time_threshold, recovery_notification, is_slow, slow_response_count, last_slow_response_at,
			dns_timeout, ssl_timeout, dns_resolved_ip, dns_lookup_time_ms, dns_status,
			ssl_status, ssl_issuer, ssl_valid_until, ssl_days_remaining, ssl_handshake_time_ms, ssl_version, ssl_cipher_suite,
			http_response_size, http_redirect_count, http_final_url,
			failure_reason, failure_category, failure_code, failure_details, suggested_action, health_score,
			last_notification_sent_at, last_notification_type, last_state_change_at, consecutive_failures, consecutive_successes,
			notification_cooldown_minutes, next_reminder_at, reminder_interval_minutes, last_recovery_notification_at, alert_level,
			dns_expiration_date, dns_registration_status, dns_days_remaining, last_dns_notification_at, alert_preset
		FROM monitors
		WHERE enabled = TRUE AND next_check_at <= NOW()
		ORDER BY next_check_at ASC
		LIMIT $1
	`, limit)
	if err != nil {
		return nil, fmt.Errorf("list due monitors: %w", err)
	}
	defer rows.Close()
	return scanMonitors(rows)
}

func (r *postgresMonitorRepository) RecordCheck(ctx context.Context, monitorID string, h model.HealthResult, checkedAt time.Time, intervalSeconds int) (model.Monitor, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return model.Monitor{}, fmt.Errorf("begin record check: %w", err)
	}
	defer tx.Rollback(ctx)

	// Fetch current status and consecutive checks for logic evaluation
	var currentStatus string
	var consecutiveFailures int
	var consecutiveSuccesses int
	var lastStateChangeAt *time.Time
	err = tx.QueryRow(ctx, `
		SELECT current_status, consecutive_failures, consecutive_successes, last_state_change_at
		FROM monitors
		WHERE id = $1
		FOR UPDATE
	`, monitorID).Scan(&currentStatus, &consecutiveFailures, &consecutiveSuccesses, &lastStateChangeAt)
	if err != nil {
		return model.Monitor{}, fmt.Errorf("lock monitor: %w", err)
	}

	// Fetch consecutive failure threshold dynamically from settings (default to 1)
	threshold := 1
	var thresholdStr string
	err = tx.QueryRow(ctx, "SELECT value FROM app_settings WHERE key = 'consecutive_failure_threshold'").Scan(&thresholdStr)
	if err == nil && thresholdStr != "" {
		if parsed, err := strconv.Atoi(thresholdStr); err == nil && parsed >= 1 {
			threshold = parsed
		}
	}

	newStatus := currentStatus
	newConsecutiveFailures := consecutiveFailures
	newConsecutiveSuccesses := consecutiveSuccesses
	newStateChangeAt := lastStateChangeAt

	if currentStatus == "PENDING" {
		newStatus = h.OverallStatus
		newStateChangeAt = &checkedAt
		if h.OverallStatus == "DOWN" {
			newConsecutiveFailures = 1
			newConsecutiveSuccesses = 0
		} else if h.OverallStatus == "UP" {
			newConsecutiveSuccesses = 1
			newConsecutiveFailures = 0
		}
	} else if h.OverallStatus == "DOWN" {
		newConsecutiveFailures++
		newConsecutiveSuccesses = 0
		if currentStatus != "DOWN" && newConsecutiveFailures >= threshold {
			newStatus = "DOWN"
			newStateChangeAt = &checkedAt
		}
	} else if h.OverallStatus == "UP" {
		newConsecutiveSuccesses++
		newConsecutiveFailures = 0
		if currentStatus != "UP" && newConsecutiveSuccesses >= 1 {
			newStatus = "UP"
			newStateChangeAt = &checkedAt
		}
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO monitor_checks(
			monitor_id, status, http_status_code, response_time_ms, error_message, checked_at,
			dns_resolved_ip, dns_lookup_time_ms, dns_status,
			ssl_status, ssl_issuer, ssl_valid_until, ssl_days_remaining, ssl_handshake_time_ms, ssl_version, ssl_cipher_suite,
			http_response_size, http_redirect_count, http_final_url,
			failure_reason, failure_category, failure_code, failure_details, suggested_action, health_score
		)
		VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25)
	`,
		monitorID, h.OverallStatus, h.HTTPStatusCode, h.ResponseTimeMS, h.FailureDetails, checkedAt,
		h.DNSResolvedIP, h.DNSLookupTimeMS, h.DNSStatus,
		h.SSLStatus, h.SSLIssuer, h.SSLValidUntil, h.SSLDaysRemaining, h.SSLHandshakeTimeMS, h.SSLVersion, h.SSLCipherSuite,
		h.HTTPResponseSize, h.HTTPRedirectCount, h.HTTPFinalURL,
		h.FailureReason, h.FailureCategory, h.FailureCode, h.FailureDetails, h.SuggestedAction, h.HealthScore,
	); err != nil {
		return model.Monitor{}, fmt.Errorf("insert monitor check: %w", err)
	}

	row := tx.QueryRow(ctx, `
		WITH uptime AS (
			SELECT COALESCE(ROUND((COUNT(*) FILTER (WHERE status = 'UP')::numeric / NULLIF(COUNT(*), 0)) * 100, 3), 0) AS percentage
			FROM monitor_checks
			WHERE monitor_id = $1
		)
		UPDATE monitors
		SET current_status = $2,
			http_status_code = $3,
			response_time_ms = $4,
			last_checked_at = $5::timestamptz,
			uptime_percentage = uptime.percentage,
			next_check_at = $33::timestamptz + ($6 * interval '1 second'),
			is_slow = $7,
			slow_response_count = CASE WHEN $34 = TRUE THEN slow_response_count + 1 ELSE slow_response_count END,
			last_slow_response_at = CASE WHEN $35 = TRUE THEN $36::timestamptz ELSE last_slow_response_at END,
			
			dns_resolved_ip = $8,
			dns_lookup_time_ms = $9,
			dns_status = $10,
			ssl_status = $11,
			ssl_issuer = $12,
			ssl_valid_until = $13,
			ssl_days_remaining = $14,
			ssl_handshake_time_ms = $15,
			ssl_version = $16,
			ssl_cipher_suite = $17,
			http_response_size = $18,
			http_redirect_count = $19,
			http_final_url = $20,
			failure_reason = $21,
			failure_category = $22,
			failure_code = $23,
			failure_details = $24,
			suggested_action = $25,
			health_score = $26,
			consecutive_failures = $27,
			consecutive_successes = $28,
			last_state_change_at = $29,
			
			dns_expiration_date = $30,
			dns_registration_status = $31,
			dns_days_remaining = $32,
			
			updated_at = NOW()
		FROM uptime
		WHERE monitors.id = $1
		RETURNING id, name, url, check_interval, timeout, monitoring_region, tags, enabled, current_status,
			http_status_code, response_time_ms, last_checked_at, uptime_percentage, next_check_at, created_at, updated_at,
			enable_alerts, alert_email, response_time_threshold, recovery_notification, is_slow, slow_response_count, last_slow_response_at,
			dns_timeout, ssl_timeout, dns_resolved_ip, dns_lookup_time_ms, dns_status,
			ssl_status, ssl_issuer, ssl_valid_until, ssl_days_remaining, ssl_handshake_time_ms, ssl_version, ssl_cipher_suite,
			http_response_size, http_redirect_count, http_final_url,
			failure_reason, failure_category, failure_code, failure_details, suggested_action, health_score,
			last_notification_sent_at, last_notification_type, last_state_change_at, consecutive_failures, consecutive_successes,
			notification_cooldown_minutes, next_reminder_at, reminder_interval_minutes, last_recovery_notification_at, alert_level,
			dns_expiration_date, dns_registration_status, dns_days_remaining, last_dns_notification_at, alert_preset
	`,
		monitorID, newStatus, h.HTTPStatusCode, h.ResponseTimeMS, checkedAt, intervalSeconds, h.IsSlow,
		h.DNSResolvedIP, h.DNSLookupTimeMS, h.DNSStatus,
		h.SSLStatus, h.SSLIssuer, h.SSLValidUntil, h.SSLDaysRemaining, h.SSLHandshakeTimeMS, h.SSLVersion, h.SSLCipherSuite,
		h.HTTPResponseSize, h.HTTPRedirectCount, h.HTTPFinalURL,
		h.FailureReason, h.FailureCategory, h.FailureCode, h.FailureDetails, h.SuggestedAction, h.HealthScore,
		newConsecutiveFailures, newConsecutiveSuccesses, newStateChangeAt,
		h.DNSExpirationDate, h.DNSRegistrationStatus, h.DNSDaysRemaining,
		checkedAt, h.IsSlow, h.IsSlow, checkedAt, // $33, $34, $35, $36
	)
	
	updated, err := scanMonitor(row)
	if err != nil {
		return model.Monitor{}, fmt.Errorf("update monitor after check returning: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return model.Monitor{}, fmt.Errorf("commit record check: %w", err)
	}
	return updated, nil
}

func (r *postgresMonitorRepository) UpdateNotificationStatus(ctx context.Context, id string, lastSentAt *time.Time, lastType *string, nextReminderAt *time.Time, reminderInterval int, lastRecoveryAt *time.Time) error {
	_, err := r.db.Exec(ctx, `
		UPDATE monitors
		SET last_notification_sent_at = $2,
			last_notification_type = $3,
			next_reminder_at = $4,
			reminder_interval_minutes = $5,
			last_recovery_notification_at = $6
		WHERE id = $1
	`, id, lastSentAt, lastType, nextReminderAt, reminderInterval, lastRecoveryAt)
	if err != nil {
		return fmt.Errorf("update monitor notification status: %w", err)
	}
	return nil
}

func (r *postgresMonitorRepository) GetStats(ctx context.Context) (model.DashboardStats, error) {
	var stats model.DashboardStats
	err := r.db.QueryRow(ctx, `
		SELECT
			COUNT(*)::int AS total,
			COUNT(*) FILTER (WHERE enabled = TRUE)::int AS enabled,
			COUNT(*) FILTER (WHERE current_status = 'UP')::int AS up,
			COUNT(*) FILTER (WHERE current_status = 'DOWN')::int AS down,
			COUNT(*) FILTER (WHERE current_status = 'PENDING')::int AS pending,
			COALESCE(AVG(uptime_percentage), 0)::float8 AS average_uptime,
			COALESCE(AVG(response_time_ms) FILTER (WHERE response_time_ms IS NOT NULL), 0)::float8 AS average_response_ms
		FROM monitors
	`).Scan(
		&stats.TotalMonitors,
		&stats.EnabledMonitors,
		&stats.UpMonitors,
		&stats.DownMonitors,
		&stats.PendingMonitors,
		&stats.AverageUptime,
		&stats.AverageResponseMS,
	)
	if err != nil {
		return model.DashboardStats{}, fmt.Errorf("get monitor stats: %w", err)
	}
	return stats, nil
}

func (r *postgresMonitorRepository) GetActivity(ctx context.Context, page, perPage int) (model.PaginatedActivityResponse, error) {
	dateStr, _ := ctx.Value("activity_date").(string)
	monitorID, _ := ctx.Value("activity_monitor_id").(string)
	statusStr, _ := ctx.Value("activity_status").(string)
	searchStr, _ := ctx.Value("activity_search").(string)

	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 100
	}
	offset := (page - 1) * perPage

	whereClause := "WHERE 1=1"
	args := []interface{}{}
	argIdx := 1

	if dateStr != "" {
		whereClause += fmt.Sprintf(" AND c.checked_at::date = $%d::date", argIdx)
		args = append(args, dateStr)
		argIdx++
	} else {
		whereClause += " AND c.checked_at >= NOW() - INTERVAL '4 days'"
	}

	if monitorID != "" && monitorID != "ALL" {
		whereClause += fmt.Sprintf(" AND c.monitor_id = $%d::uuid", argIdx)
		args = append(args, monitorID)
		argIdx++
	}

	if statusStr != "" && statusStr != "ALL" {
		whereClause += fmt.Sprintf(" AND c.status = $%d", argIdx)
		args = append(args, statusStr)
		argIdx++
	}

	if searchStr != "" {
		whereClause += fmt.Sprintf(" AND (m.name ILIKE '%%' || $%d || '%%' OR m.url ILIKE '%%' || $%d || '%%')", argIdx, argIdx)
		args = append(args, searchStr)
		argIdx++
	}

	countQuery := fmt.Sprintf(`
		SELECT 
			COUNT(*), 
			COUNT(*) FILTER (WHERE c.status = 'DOWN'), 
			COALESCE(AVG(c.response_time_ms), 0)
		FROM monitor_checks c
		JOIN monitors m ON m.id = c.monitor_id
		%s
	`, whereClause)

	var total, totalFailures int
	var avgLatencyFloat float64
	err := r.db.QueryRow(ctx, countQuery, args...).Scan(&total, &totalFailures, &avgLatencyFloat)
	if err != nil {
		return model.PaginatedActivityResponse{}, fmt.Errorf("count activity: %w", err)
	}

	avgLatency := int(avgLatencyFloat + 0.5)
	var successRate float64
	if total > 0 {
		successRate = float64(total-totalFailures) / float64(total) * 100.0
		successRate = float64(int(successRate*10+0.5)) / 10.0
	} else {
		successRate = 100.0
	}

	totalPages := 0
	if total > 0 {
		totalPages = (total + perPage - 1) / perPage
	}

	dataArgs := append([]interface{}{}, args...)
	limitArgIdx := argIdx
	offsetArgIdx := argIdx + 1
	dataQuery := fmt.Sprintf(`
		SELECT c.id, c.monitor_id, m.name, m.url, c.status, c.http_status_code, c.response_time_ms,
			COALESCE(c.error_message, ''), c.checked_at,
			c.dns_resolved_ip, c.dns_lookup_time_ms, c.dns_status,
			c.ssl_status, c.ssl_issuer, c.ssl_valid_until, c.ssl_days_remaining, c.ssl_handshake_time_ms, c.ssl_version, c.ssl_cipher_suite,
			c.http_response_size, c.http_redirect_count, c.http_final_url,
			c.failure_reason, c.failure_category, c.failure_code, c.failure_details, c.suggested_action,
			c.health_score
		FROM monitor_checks c
		JOIN monitors m ON m.id = c.monitor_id
		%s
		ORDER BY c.checked_at DESC
		LIMIT $%d OFFSET $%d
	`, whereClause, limitArgIdx, offsetArgIdx)

	dataArgs = append(dataArgs, perPage, offset)

	rows, err := r.db.Query(ctx, dataQuery, dataArgs...)
	if err != nil {
		return model.PaginatedActivityResponse{}, fmt.Errorf("query activity data: %w", err)
	}
	defer rows.Close()

	items := []model.ActivityItem{}
	for rows.Next() {
		var item model.ActivityItem
		if err := rows.Scan(
			&item.ID, &item.MonitorID, &item.MonitorName, &item.URL, &item.Status, &item.HTTPStatusCode, &item.ResponseTimeMS,
			&item.ErrorMessage, &item.CheckedAt,
			&item.DNSResolvedIP, &item.DNSLookupTimeMS, &item.DNSStatus,
			&item.SSLStatus, &item.SSLIssuer, &item.SSLValidUntil, &item.SSLDaysRemaining, &item.SSLHandshakeTimeMS, &item.SSLVersion, &item.SSLCipherSuite,
			&item.HTTPResponseSize, &item.HTTPRedirectCount, &item.HTTPFinalURL,
			&item.FailureReason, &item.FailureCategory, &item.FailureCode, &item.FailureDetails, &item.SuggestedAction,
			&item.HealthScore,
		); err != nil {
			return model.PaginatedActivityResponse{}, fmt.Errorf("scan activity item: %w", err)
		}
		items = append(items, item)
	}

	return model.PaginatedActivityResponse{
		Items:         items,
		Total:         total,
		Page:          page,
		PerPage:       perPage,
		TotalPages:    totalPages,
		SuccessRate:   successRate,
		AvgLatency:    avgLatency,
		TotalFailures: totalFailures,
	}, nil
}

func scanMonitors(rows pgx.Rows) ([]model.Monitor, error) {
	monitors := []model.Monitor{}
	for rows.Next() {
		monitor, err := scanMonitor(rows)
		if err != nil {
			return nil, err
		}
		monitors = append(monitors, monitor)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate monitors: %w", err)
	}
	return monitors, nil
}

type monitorScanner interface {
	Scan(dest ...any) error
}

func scanMonitor(row monitorScanner) (model.Monitor, error) {
	var monitor model.Monitor
	err := row.Scan(
		&monitor.ID,
		&monitor.Name,
		&monitor.URL,
		&monitor.CheckInterval,
		&monitor.Timeout,
		&monitor.MonitoringRegion,
		&monitor.Tags,
		&monitor.Enabled,
		&monitor.CurrentStatus,
		&monitor.HTTPStatusCode,
		&monitor.ResponseTimeMS,
		&monitor.LastCheckedAt,
		&monitor.UptimePercentage,
		&monitor.NextCheckAt,
		&monitor.CreatedAt,
		&monitor.UpdatedAt,
		&monitor.EnableAlerts,
		&monitor.AlertEmail,
		&monitor.ResponseTimeThreshold,
		&monitor.RecoveryNotification,
		&monitor.IsSlow,
		&monitor.SlowResponseCount,
		&monitor.LastSlowResponseAt,
		&monitor.DNSTimeout,
		&monitor.SSLTimeout,
		&monitor.DNSResolvedIP,
		&monitor.DNSLookupTimeMS,
		&monitor.DNSStatus,
		&monitor.SSLStatus,
		&monitor.SSLIssuer,
		&monitor.SSLValidUntil,
		&monitor.SSLDaysRemaining,
		&monitor.SSLHandshakeTimeMS,
		&monitor.SSLVersion,
		&monitor.SSLCipherSuite,
		&monitor.HTTPResponseSize,
		&monitor.HTTPRedirectCount,
		&monitor.HTTPFinalURL,
		&monitor.FailureReason,
		&monitor.FailureCategory,
		&monitor.FailureCode,
		&monitor.FailureDetails,
		&monitor.SuggestedAction,
		&monitor.HealthScore,
		&monitor.LastNotificationSentAt,
		&monitor.LastNotificationType,
		&monitor.LastStateChangeAt,
		&monitor.ConsecutiveFailures,
		&monitor.ConsecutiveSuccesses,
		&monitor.NotificationCooldownMins,
		&monitor.NextReminderAt,
		&monitor.ReminderIntervalMins,
		&monitor.LastRecoveryNotificationAt,
		&monitor.AlertLevel,
		&monitor.DNSExpirationDate,
		&monitor.DNSRegistrationStatus,
		&monitor.DNSDaysRemaining,
		&monitor.LastDNSNotificationAt,
		&monitor.AlertPreset,
	)
	if err != nil {
		return model.Monitor{}, err
	}
	monitor.Status = monitor.CurrentStatus
	return monitor, nil
}

func mapDBError(err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return model.ErrNotFound
	}

	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return model.ErrConflict
	}

	return err
}

func (r *postgresMonitorRepository) GetLastChecksStatus(ctx context.Context, monitorID string, limit int) ([]string, error) {
	rows, err := r.db.Query(ctx, `
		SELECT status
		FROM monitor_checks
		WHERE monitor_id = $1
		ORDER BY checked_at DESC
		LIMIT $2
	`, monitorID, limit)
	if err != nil {
		return nil, fmt.Errorf("get last checks status: %w", err)
	}
	defer rows.Close()

	var statuses []string
	for rows.Next() {
		var s string
		if err := rows.Scan(&s); err != nil {
			return nil, fmt.Errorf("scan check status: %w", err)
		}
		statuses = append(statuses, s)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate check statuses: %w", err)
	}
	return statuses, nil
}
