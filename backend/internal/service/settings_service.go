package service

import (
	"context"

	"websage/backend/internal/model"
	"websage/backend/internal/repository"
	"websage/backend/internal/utils"
)

type SettingsService interface {
	Get(ctx context.Context) (model.AppSettings, error)
	Update(ctx context.Context, request model.SettingsRequest) (model.AppSettings, error)
	GetNotificationSettings(ctx context.Context) (model.NotificationSettings, error)
	UpdateNotificationSettings(ctx context.Context, settings model.NotificationSettings) (model.NotificationSettings, error)
}

type settingsService struct {
	settings repository.SettingsRepository
}

func NewSettingsService(settings repository.SettingsRepository) SettingsService {
	return &settingsService{settings: settings}
}

func (s *settingsService) Get(ctx context.Context) (model.AppSettings, error) {
	return s.settings.Get(ctx)
}

func (s *settingsService) Update(ctx context.Context, request model.SettingsRequest) (model.AppSettings, error) {
	if request.MaxConcurrentChecks < 1 || request.MaxConcurrentChecks > 500 {
		return model.AppSettings{}, utils.ValidationError("max_concurrent_checks", "Concurrent checks must be between 1 and 500")
	}
	return s.settings.Update(ctx, model.AppSettings{MaxConcurrentChecks: request.MaxConcurrentChecks})
}

func (s *settingsService) GetNotificationSettings(ctx context.Context) (model.NotificationSettings, error) {
	return s.settings.GetNotificationSettings(ctx)
}

func (s *settingsService) UpdateNotificationSettings(ctx context.Context, settings model.NotificationSettings) (model.NotificationSettings, error) {
	if settings.SMTPPort < 1 || settings.SMTPPort > 65535 {
		return model.NotificationSettings{}, utils.ValidationError("smtp_port", "SMTP Port must be between 1 and 65535")
	}
	if settings.CooldownMinutes < 1 {
		return model.NotificationSettings{}, utils.ValidationError("cooldown_minutes", "Cooldown must be at least 1 minute")
	}
	if settings.ConsecutiveFailureThreshold < 1 {
		return model.NotificationSettings{}, utils.ValidationError("consecutive_failure_threshold", "Consecutive failure threshold must be at least 1")
	}
	if settings.RetryCount < 0 || settings.RetryCount > 10 {
		return model.NotificationSettings{}, utils.ValidationError("retry_count", "Retry count must be between 0 and 10")
	}
	return s.settings.UpdateNotificationSettings(ctx, settings)
}

