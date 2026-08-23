package service

import (
	"context"
	"errors"
	"strings"

	"websage/backend/internal/model"
	"websage/backend/internal/repository"
	"websage/backend/internal/utils"

	"github.com/google/uuid"
)

type MonitorService interface {
	Create(ctx context.Context, request model.MonitorRequest) (model.Monitor, error)
	List(ctx context.Context) ([]model.Monitor, error)
	GetByID(ctx context.Context, id string) (model.Monitor, error)
	Update(ctx context.Context, id string, request model.MonitorRequest) (model.Monitor, error)
	Delete(ctx context.Context, id string) error
	Stats(ctx context.Context) (model.DashboardStats, error)
	Activity(ctx context.Context, page, perPage int) (model.PaginatedActivityResponse, error)
}

type monitorService struct {
	monitors            MonitorDataStore
	settings            SettingsService
	subscriptionService NotificationSubscriptionService
}

type MonitorDataStore interface {
	repository.MonitorRepository
}

func NewMonitorService(monitors MonitorDataStore, settings SettingsService, subscriptionService NotificationSubscriptionService) MonitorService {
	return &monitorService{
		monitors:            monitors,
		settings:            settings,
		subscriptionService: subscriptionService,
	}
}

func (s *monitorService) Create(ctx context.Context, request model.MonitorRequest) (model.Monitor, error) {
	monitor, err := monitorFromRequest(request)
	if err != nil {
		return model.Monitor{}, err
	}
	created, err := s.monitors.Create(ctx, monitor)
	if err != nil {
		return model.Monitor{}, err
	}

	if s.subscriptionService != nil {
		_ = s.subscriptionService.DetectAndConfirmMonitorEmail(ctx, nil, created)
	}

	return created, nil
}

func (s *monitorService) List(ctx context.Context) ([]model.Monitor, error) {
	return s.monitors.List(ctx)
}

func (s *monitorService) GetByID(ctx context.Context, id string) (model.Monitor, error) {
	if err := validateID(id); err != nil {
		return model.Monitor{}, err
	}
	return s.monitors.GetByID(ctx, id)
}

func (s *monitorService) Update(ctx context.Context, id string, request model.MonitorRequest) (model.Monitor, error) {
	if err := validateID(id); err != nil {
		return model.Monitor{}, err
	}

	existing, err := s.monitors.GetByID(ctx, id)
	if err != nil {
		return model.Monitor{}, err
	}

	monitor, err := monitorFromRequest(request)
	if err != nil {
		return model.Monitor{}, err
	}
	updated, err := s.monitors.Update(ctx, id, monitor)
	if err != nil {
		return model.Monitor{}, err
	}

	if s.subscriptionService != nil {
		_ = s.subscriptionService.DetectAndConfirmMonitorEmail(ctx, &existing, updated)
	}

	return updated, nil
}

func (s *monitorService) Delete(ctx context.Context, id string) error {
	if err := validateID(id); err != nil {
		return err
	}
	return s.monitors.Delete(ctx, id)
}

func (s *monitorService) Stats(ctx context.Context) (model.DashboardStats, error) {
	stats, err := s.monitors.GetStats(ctx)
	if err != nil {
		return model.DashboardStats{}, err
	}
	settings, err := s.settings.Get(ctx)
	if err != nil {
		return model.DashboardStats{}, err
	}
	stats.MaxConcurrentChecks = settings.MaxConcurrentChecks
	return stats, nil
}

func (s *monitorService) Activity(ctx context.Context, page, perPage int) (model.PaginatedActivityResponse, error) {
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 100
	}
	return s.monitors.GetActivity(ctx, page, perPage)
}

func monitorFromRequest(request model.MonitorRequest) (model.Monitor, error) {
	name := strings.TrimSpace(request.Name)
	if name == "" {
		return model.Monitor{}, utils.ValidationError("name", "Website name is required")
	}
	if len(name) > 120 {
		return model.Monitor{}, utils.ValidationError("name", "Website name must be 120 characters or fewer")
	}

	normalizedURL, err := utils.ValidatePublicURL(request.URL)
	if err != nil {
		return model.Monitor{}, err
	}

	if request.CheckInterval < 30 {
		return model.Monitor{}, utils.ValidationError("check_interval", "Check interval must be at least 30 seconds")
	}
	if request.CheckInterval > 86400 {
		return model.Monitor{}, utils.ValidationError("check_interval", "Check interval cannot exceed 86400 seconds")
	}
	if request.Timeout < 1 || request.Timeout > 120 {
		return model.Monitor{}, utils.ValidationError("timeout", "Timeout must be between 1 and 120 seconds")
	}

	region := strings.TrimSpace(request.MonitoringRegion)
	if region == "" {
		return model.Monitor{}, utils.ValidationError("monitoring_region", "Monitoring region is required")
	}
	if len(region) > 80 {
		return model.Monitor{}, utils.ValidationError("monitoring_region", "Monitoring region must be 80 characters or fewer")
	}

	tags := make([]string, 0, len(request.Tags))
	seen := map[string]struct{}{}
	for _, tag := range request.Tags {
		clean := strings.TrimSpace(tag)
		if clean == "" {
			continue
		}
		if len(clean) > 40 {
			return model.Monitor{}, utils.ValidationError("tags", "Tags must be 40 characters or fewer")
		}
		key := strings.ToLower(clean)
		if _, ok := seen[key]; ok {
			continue
		}
		seen[key] = struct{}{}
		tags = append(tags, clean)
	}
	if len(tags) > 12 {
		return model.Monitor{}, utils.ValidationError("tags", "A monitor can have up to 12 tags")
	}

	enabled := true
	if request.Enabled != nil {
		enabled = *request.Enabled
	}

	enableAlerts := true
	if request.EnableAlerts != nil {
		enableAlerts = *request.EnableAlerts
	}

	recoveryNotification := true
	if request.RecoveryNotification != nil {
		recoveryNotification = *request.RecoveryNotification
	}

	preset := strings.ToLower(strings.TrimSpace(request.AlertPreset))
	if preset == "" {
		preset = "default"
	}
	if preset != "default" && preset != "critical" && preset != "business" && preset != "development" {
		return model.Monitor{}, utils.ValidationError("alert_preset", "Alert preset must be one of: default, critical, business, development")
	}

	defaultCooldown := 30
	defaultReminder := 30

	switch preset {
	case "critical":
		defaultCooldown = 5
		defaultReminder = 5
	case "business":
		defaultCooldown = 15
		defaultReminder = 15
	case "development":
		defaultCooldown = 60
		defaultReminder = 60
	}

	cooldown := request.NotificationCooldownMins
	if cooldown <= 0 {
		cooldown = defaultCooldown
	}
	reminderInterval := request.ReminderIntervalMins
	if reminderInterval <= 0 {
		reminderInterval = defaultReminder
	}

	return model.Monitor{
		Name:                  name,
		URL:                   normalizedURL,
		CheckInterval:         request.CheckInterval,
		Timeout:               request.Timeout,
		MonitoringRegion:      region,
		Tags:                  tags,
		Enabled:               enabled,
		EnableAlerts:          enableAlerts,
		AlertEmail:            request.AlertEmail,
		ResponseTimeThreshold: request.ResponseTimeThreshold,
		RecoveryNotification:  recoveryNotification,
		NotificationCooldownMins: cooldown,
		ReminderIntervalMins:     reminderInterval,
		AlertLevel:               "HIGH",
		AlertPreset:              preset,
	}, nil
}

func validateID(id string) error {
	if _, err := uuid.Parse(id); err != nil {
		return utils.ValidationError("id", "Invalid monitor id")
	}
	return nil
}

func IsClientError(err error) bool {
	return errors.Is(err, utils.ErrValidation) || errors.Is(err, utils.ErrInvalidURL)
}
