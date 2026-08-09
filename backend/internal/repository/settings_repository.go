package repository

import (
	"context"
	"fmt"
	"strconv"

	"websage/backend/internal/model"

	"github.com/jackc/pgx/v5/pgxpool"
)

type SettingsRepository interface {
	Get(ctx context.Context) (model.AppSettings, error)
	Update(ctx context.Context, settings model.AppSettings) (model.AppSettings, error)
	GetNotificationSettings(ctx context.Context) (model.NotificationSettings, error)
	UpdateNotificationSettings(ctx context.Context, settings model.NotificationSettings) (model.NotificationSettings, error)
}

type postgresSettingsRepository struct {
	db *pgxpool.Pool
}

func NewSettingsRepository(db *pgxpool.Pool) SettingsRepository {
	return &postgresSettingsRepository{db: db}
}

func (r *postgresSettingsRepository) Get(ctx context.Context) (model.AppSettings, error) {
	var value string
	if err := r.db.QueryRow(ctx, "SELECT value FROM app_settings WHERE key = 'max_concurrent_checks'").Scan(&value); err != nil {
		return model.AppSettings{}, fmt.Errorf("get settings: %w", err)
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return model.AppSettings{}, fmt.Errorf("parse max_concurrent_checks: %w", err)
	}
	return model.AppSettings{MaxConcurrentChecks: parsed}, nil
}

func (r *postgresSettingsRepository) Update(ctx context.Context, settings model.AppSettings) (model.AppSettings, error) {
	_, err := r.db.Exec(ctx, `
		INSERT INTO app_settings(key, value, updated_at)
		VALUES('max_concurrent_checks', $1, NOW())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
	`, strconv.Itoa(settings.MaxConcurrentChecks))
	if err != nil {
		return model.AppSettings{}, fmt.Errorf("update settings: %w", err)
	}
	return settings, nil
}

func (r *postgresSettingsRepository) GetNotificationSettings(ctx context.Context) (model.NotificationSettings, error) {
	rows, err := r.db.Query(ctx, "SELECT key, value FROM app_settings")
	if err != nil {
		return model.NotificationSettings{}, fmt.Errorf("get notification settings: %w", err)
	}
	defer rows.Close()

	settingsMap := make(map[string]string)
	for rows.Next() {
		var k, v string
		if err := rows.Scan(&k, &v); err != nil {
			return model.NotificationSettings{}, err
		}
		settingsMap[k] = v
	}

	parseInt := func(key string, fallback int) int {
		if val, ok := settingsMap[key]; ok {
			if parsed, err := strconv.Atoi(val); err == nil {
				return parsed
			}
		}
		return fallback
	}

	parseBool := func(key string, fallback bool) bool {
		if val, ok := settingsMap[key]; ok {
			return val == "true"
		}
		return fallback
	}

	return model.NotificationSettings{
		SMTPHost:                    settingsMap["smtp_host"],
		SMTPPort:                    parseInt("smtp_port", 587),
		SMTPUsername:                settingsMap["smtp_username"],
		SMTPPassword:                settingsMap["smtp_password"],
		SMTPFromEmail:               settingsMap["smtp_from_email"],
		SMTPFromName:                settingsMap["smtp_from_name"],
		EmailNotificationsEnabled:   parseBool("email_notifications_enabled", false),
		SendDownAlerts:              parseBool("send_down_alerts", true),
		SendRecoveryAlerts:          parseBool("send_recovery_alerts", true),
		CooldownMinutes:             parseInt("cooldown_minutes", 15),
		ConsecutiveFailureThreshold: parseInt("consecutive_failure_threshold", 3),
		RetryCount:                  parseInt("retry_count", 3),
		FrontendURL:                 settingsMap["frontend_url"],
	}, nil
}

func (r *postgresSettingsRepository) UpdateNotificationSettings(ctx context.Context, settings model.NotificationSettings) (model.NotificationSettings, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return model.NotificationSettings{}, err
	}
	defer tx.Rollback(ctx)

	upsert := func(key, value string) error {
		_, err := tx.Exec(ctx, `
			INSERT INTO app_settings(key, value, updated_at)
			VALUES($1, $2, NOW())
			ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
		`, key, value)
		return err
	}

	if err := upsert("smtp_host", settings.SMTPHost); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("smtp_port", strconv.Itoa(settings.SMTPPort)); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("smtp_username", settings.SMTPUsername); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("smtp_password", settings.SMTPPassword); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("smtp_from_email", settings.SMTPFromEmail); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("smtp_from_name", settings.SMTPFromName); err != nil { return model.NotificationSettings{}, err }
	
	boolToStr := func(b bool) string {
		if b { return "true" }
		return "false"
	}
	if err := upsert("email_notifications_enabled", boolToStr(settings.EmailNotificationsEnabled)); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("send_down_alerts", boolToStr(settings.SendDownAlerts)); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("send_recovery_alerts", boolToStr(settings.SendRecoveryAlerts)); err != nil { return model.NotificationSettings{}, err }
	
	if err := upsert("cooldown_minutes", strconv.Itoa(settings.CooldownMinutes)); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("consecutive_failure_threshold", strconv.Itoa(settings.ConsecutiveFailureThreshold)); err != nil { return model.NotificationSettings{}, err }
	if err := upsert("retry_count", strconv.Itoa(settings.RetryCount)); err != nil { return model.NotificationSettings{}, err }

	if settings.FrontendURL != "" {
		if err := upsert("frontend_url", settings.FrontendURL); err != nil { return model.NotificationSettings{}, err }
	}

	if err := tx.Commit(ctx); err != nil {
		return model.NotificationSettings{}, err
	}
	return settings, nil
}

