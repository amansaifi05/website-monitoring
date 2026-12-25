package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"websage/backend/internal/model"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type NotificationRepository interface {
	QueueNotification(ctx context.Context, monitorID string, incidentID *string, recipient string, emailType string, subject string, body string) error
	RecordDelivery(ctx context.Context, recipient string, emailType string, subject string, body string, status string, errorMessage string) error
	GetPendingNotifications(ctx context.Context, limit int) ([]model.EmailHistoryItem, error)
	UpdateStatus(ctx context.Context, id string, status string, retryCount int, errorMessage string) error
	GetHistory(ctx context.Context, limit int) ([]model.EmailHistoryItem, error)
	GetLastSentTimeForMonitor(ctx context.Context, monitorID string) (*time.Time, error)
	HasSlowNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error)
	HasSSLWarningNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error)
	HasDNSWarningNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error)
}

type postgresNotificationRepository struct {
	db *pgxpool.Pool
}

func NewNotificationRepository(db *pgxpool.Pool) NotificationRepository {
	return &postgresNotificationRepository{db: db}
}

func (r *postgresNotificationRepository) QueueNotification(ctx context.Context, monitorID string, incidentID *string, recipient string, emailType string, subject string, body string) error {
	var incidentVal sql.NullString
	if incidentID != nil {
		incidentVal = sql.NullString{String: *incidentID, Valid: true}
	}

	var monitorVal sql.NullString
	if monitorID != "" {
		monitorVal = sql.NullString{String: monitorID, Valid: true}
	}

	var subjectVal sql.NullString
	if subject != "" {
		subjectVal = sql.NullString{String: subject, Valid: true}
	}

	var bodyVal sql.NullString
	if body != "" {
		bodyVal = sql.NullString{String: body, Valid: true}
	}

	_, err := r.db.Exec(ctx, `
		INSERT INTO notification_queue(monitor_id, incident_id, recipient, email_type, status, retry_count, subject, body)
		VALUES($1, $2, $3, $4, 'PENDING', 0, $5, $6)
	`, monitorVal, incidentVal, recipient, emailType, subjectVal, bodyVal)

	if err != nil {
		return fmt.Errorf("queue notification: %w", err)
	}
	return nil
}

// RecordDelivery stores email attempts that are sent immediately (such as
// invitations and SMTP tests) so they appear alongside queued monitor alerts.
func (r *postgresNotificationRepository) RecordDelivery(ctx context.Context, recipient string, emailType string, subject string, body string, status string, errorMessage string) error {
	_, err := r.db.Exec(ctx, `
		INSERT INTO notification_queue(recipient, email_type, status, retry_count, error_message, subject, body, sent_at)
		VALUES($1, $2, $3, 0, NULLIF($4, ''), NULLIF($5, ''), NULLIF($6, ''), CASE WHEN $3 = 'SENT' THEN NOW() ELSE NULL END)
	`, recipient, emailType, status, errorMessage, subject, body)
	if err != nil {
		return fmt.Errorf("record email delivery: %w", err)
	}
	return nil
}

func (r *postgresNotificationRepository) GetPendingNotifications(ctx context.Context, limit int) ([]model.EmailHistoryItem, error) {
	rows, err := r.db.Query(ctx, `
		SELECT q.id, COALESCE(q.monitor_id::text, ''), COALESCE(m.name, ''), COALESCE(m.url, ''), q.recipient, q.email_type, q.status, q.retry_count,
			COALESCE(i.error_message, ''), q.created_at, q.sent_at,
			i.started_at, i.resolved_at,
			COALESCE(q.subject, ''), COALESCE(q.body, '')
		FROM notification_queue q
		LEFT JOIN monitors m ON m.id = q.monitor_id
		LEFT JOIN incidents i ON i.id = q.incident_id
		WHERE q.status = 'PENDING' OR (q.status = 'FAILED' AND q.retry_count < 3)
		ORDER BY q.created_at ASC
		LIMIT $1
	`, limit)
	if err != nil {
		return nil, fmt.Errorf("get pending notifications: %w", err)
	}
	defer rows.Close()

	items := []model.EmailHistoryItem{}
	for rows.Next() {
		var item model.EmailHistoryItem
		var sentAt *time.Time
		var startedAt *time.Time
		var resolvedAt *time.Time
		if err := rows.Scan(&item.ID, &item.MonitorID, &item.MonitorName, &item.URL, &item.Recipient, &item.EmailType, &item.Status, &item.RetryCount, &item.ErrorMessage, &item.CreatedAt, &sentAt, &startedAt, &resolvedAt, &item.Subject, &item.Body); err != nil {
			return nil, fmt.Errorf("scan pending notification: %w", err)
		}
		item.SentAt = sentAt
		item.IncidentStart = startedAt
		item.IncidentEnd = resolvedAt
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate pending notifications: %w", err)
	}
	return items, nil
}

func (r *postgresNotificationRepository) UpdateStatus(ctx context.Context, id string, status string, retryCount int, errorMessage string) error {
	var err error
	if status == "SENT" {
		_, err = r.db.Exec(ctx, `
			UPDATE notification_queue
			SET status = $2,
				retry_count = $3,
				error_message = NULL,
				sent_at = NOW()
			WHERE id = $1
		`, id, status, retryCount)
	} else {
		_, err = r.db.Exec(ctx, `
			UPDATE notification_queue
			SET status = $2,
				retry_count = $3,
				error_message = NULLIF($4, '')
			WHERE id = $1
		`, id, status, retryCount, errorMessage)
	}

	if err != nil {
		return fmt.Errorf("update notification status: %w", err)
	}
	return nil
}

func (r *postgresNotificationRepository) GetHistory(ctx context.Context, limit int) ([]model.EmailHistoryItem, error) {
	rows, err := r.db.Query(ctx, `
		SELECT q.id, COALESCE(q.monitor_id::text, ''), COALESCE(m.name, ''), COALESCE(m.url, ''), q.recipient, q.email_type, q.status, q.retry_count,
			COALESCE(q.error_message, ''), q.created_at, q.sent_at,
			i.started_at, i.resolved_at,
			COALESCE(q.subject, ''), COALESCE(q.body, '')
		FROM notification_queue q
		LEFT JOIN monitors m ON m.id = q.monitor_id
		LEFT JOIN incidents i ON i.id = q.incident_id
		ORDER BY q.created_at DESC
		LIMIT $1
	`, limit)
	if err != nil {
		return nil, fmt.Errorf("get notification history: %w", err)
	}
	defer rows.Close()

	items := []model.EmailHistoryItem{}
	for rows.Next() {
		var item model.EmailHistoryItem
		var sentAt *time.Time
		var startedAt *time.Time
		var resolvedAt *time.Time
		if err := rows.Scan(&item.ID, &item.MonitorID, &item.MonitorName, &item.URL, &item.Recipient, &item.EmailType, &item.Status, &item.RetryCount, &item.ErrorMessage, &item.CreatedAt, &sentAt, &startedAt, &resolvedAt, &item.Subject, &item.Body); err != nil {
			return nil, fmt.Errorf("scan history item: %w", err)
		}
		item.SentAt = sentAt
		item.IncidentStart = startedAt
		item.IncidentEnd = resolvedAt
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate history items: %w", err)
	}
	return items, nil
}

func (r *postgresNotificationRepository) GetLastSentTimeForMonitor(ctx context.Context, monitorID string) (*time.Time, error) {
	var sentAt time.Time
	err := r.db.QueryRow(ctx, `
		SELECT sent_at
		FROM notification_queue
		WHERE monitor_id = $1 AND status = 'SENT'
		ORDER BY sent_at DESC
		LIMIT 1
	`, monitorID).Scan(&sentAt)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, fmt.Errorf("get last sent time: %w", err)
	}
	return &sentAt, nil
}

func (r *postgresNotificationRepository) HasSlowNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error) {
	var exists bool
	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM notification_queue
			WHERE monitor_id = $1
			  AND email_type = 'SLOW'
			  AND created_at >= NOW() - INTERVAL '24 hours'
		)
	`, monitorID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check slow notification in last 24h: %w", err)
	}
	return exists, nil
}

func (r *postgresNotificationRepository) HasSSLWarningNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error) {
	var exists bool
	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM notification_queue
			WHERE monitor_id = $1
			  AND email_type = 'SSL_WARNING'
			  AND created_at >= NOW() - INTERVAL '24 hours'
		)
	`, monitorID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check SSL warning notification in last 24h: %w", err)
	}
	return exists, nil
}

func (r *postgresNotificationRepository) HasDNSWarningNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error) {
	var exists bool
	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM notification_queue
			WHERE monitor_id = $1
			  AND email_type = 'DNS_WARNING'
			  AND created_at >= NOW() - INTERVAL '24 hours'
		)
	`, monitorID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check DNS warning notification in last 24h: %w", err)
	}
	return exists, nil
}
