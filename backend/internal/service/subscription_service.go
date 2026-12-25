package service

import (
	"context"
	"fmt"
	"log"
	"strings"
	"time"

	"websage/backend/internal/model"
	"websage/backend/internal/repository"
)

type NotificationSubscriptionService interface {
	DetectAndConfirmMonitorEmail(ctx context.Context, oldMonitor *model.Monitor, newMonitor model.Monitor) error
	ConfirmGlobalRecipient(ctx context.Context, recipient model.Recipient) error
}

type notificationSubscriptionService struct {
	monitors      repository.MonitorRepository
	notifications repository.NotificationRepository
	settings      repository.SettingsRepository
	frontendURL   string
}

func NewNotificationSubscriptionService(
	monitors repository.MonitorRepository,
	notifications repository.NotificationRepository,
	settings repository.SettingsRepository,
	frontendURL string,
) NotificationSubscriptionService {
	return &notificationSubscriptionService{
		monitors:      monitors,
		notifications: notifications,
		settings:      settings,
		frontendURL:   frontendURL,
	}
}

func parseAlertEmails(emailStr string) []string {
	var list []string
	for _, part := range strings.Split(emailStr, ",") {
		trimmed := strings.TrimSpace(strings.ToLower(part))
		if trimmed != "" {
			list = append(list, trimmed)
		}
	}
	return list
}

func (s *notificationSubscriptionService) DetectAndConfirmMonitorEmail(ctx context.Context, oldMonitor *model.Monitor, newMonitor model.Monitor) error {
	newEmails := parseAlertEmails(newMonitor.AlertEmail)
	if len(newEmails) == 0 {
		return nil
	}

	oldEmails := make(map[string]bool)
	if oldMonitor != nil {
		for _, email := range parseAlertEmails(oldMonitor.AlertEmail) {
			oldEmails[email] = true
		}
	}

	var emailsToConfirm []string
	for _, email := range newEmails {
		if !oldEmails[email] {
			emailsToConfirm = append(emailsToConfirm, email)
		}
	}

	if len(emailsToConfirm) == 0 {
		return nil
	}

	// Run in background goroutine to avoid blocking the API request
	go func() {
		bgCtx := context.Background()
		for _, email := range emailsToConfirm {
			s.runMonitorCheckAndQueue(bgCtx, newMonitor, email)
		}
	}()

	return nil
}

func (s *notificationSubscriptionService) runMonitorCheckAndQueue(ctx context.Context, monitor model.Monitor, recipientEmail string) {
	health := NewHealthService()
	result, err := health.Evaluate(ctx, monitor)
	if err != nil {
		log.Printf("subscription service: evaluate health check error: %v", err)
		return
	}

	checkedAt := time.Now().UTC()
	updated, err := s.monitors.RecordCheck(ctx, monitor.ID, result, checkedAt, monitor.CheckInterval)
	if err != nil {
		log.Printf("subscription service: record check error: %v", err)
		return
	}
	if err != nil {
		log.Printf("subscription service: get updated monitor error: %v", err)
		updated = monitor
		updated.CurrentStatus = result.OverallStatus
		updated.HTTPStatusCode = result.HTTPStatusCode
		updated.ResponseTimeMS = &result.ResponseTimeMS
		updated.LastCheckedAt = &checkedAt
	}

	globalSettings, err := s.settings.GetNotificationSettings(ctx)
	if err != nil {
		log.Printf("subscription service: get global settings error: %v", err)
		return
	}

	if !globalSettings.EmailNotificationsEnabled || !updated.EnableAlerts {
		return
	}

	appURL := globalSettings.FrontendURL
	if appURL == "" {
		appURL = s.frontendURL
	}

	subject, body := buildMonitorConfirmationEmail(updated, appURL)
	err = s.notifications.QueueNotification(ctx, updated.ID, nil, recipientEmail, "MONITOR_CONFIRMATION", subject, body)
	if err != nil {
		log.Printf("subscription service: queue confirmation notification error: %v", err)
	}
}

func (s *notificationSubscriptionService) ConfirmGlobalRecipient(ctx context.Context, recipient model.Recipient) error {
	// Run in background goroutine to avoid blocking the API request
	go func() {
		bgCtx := context.Background()
		s.runGlobalOnboarding(bgCtx, recipient)
	}()
	return nil
}

func (s *notificationSubscriptionService) runGlobalOnboarding(ctx context.Context, recipient model.Recipient) {
	globalSettings, err := s.settings.GetNotificationSettings(ctx)
	if err != nil {
		log.Printf("subscription service: failed to get global settings: %v", err)
		return
	}

	if !globalSettings.EmailNotificationsEnabled {
		return
	}

	monitors, err := s.monitors.List(ctx)
	if err != nil {
		log.Printf("subscription service: failed to list monitors: %v", err)
		return
	}

	var enabledMonitors []model.Monitor
	for _, m := range monitors {
		if m.Enabled {
			enabledMonitors = append(enabledMonitors, m)
		}
	}

	for i, m := range enabledMonitors {
		isStale := false
		if m.LastCheckedAt == nil {
			isStale = true
		} else {
			age := time.Since(*m.LastCheckedAt)
			if age >= time.Duration(m.CheckInterval)*time.Second {
				isStale = true
			}
		}

		if isStale {
			health := NewHealthService()
			result, err := health.Evaluate(ctx, m)
			if err != nil {
				log.Printf("subscription service: evaluate health check error: %v", err)
				continue
			}

			checkedAt := time.Now().UTC()
			updated, err := s.monitors.RecordCheck(ctx, m.ID, result, checkedAt, m.CheckInterval)
			if err != nil {
				log.Printf("subscription service: record global check error: %v", err)
			} else {
				enabledMonitors[i] = updated
			}
		}
	}

	appURL := globalSettings.FrontendURL
	if appURL == "" {
		appURL = s.frontendURL
	}

	subject, body := buildGlobalOnboardingEmail(enabledMonitors, appURL)
	err = s.notifications.QueueNotification(ctx, "", nil, recipient.Email, "GLOBAL_CONFIRMATION", subject, body)
	if err != nil {
		log.Printf("subscription service: queue global onboarding error: %v", err)
	}
}

func buildMonitorConfirmationEmail(monitor model.Monitor, frontendURL string) (string, string) {
	subject := fmt.Sprintf("✅ Monitoring Started — %s", monitor.Name)

	httpStatusStr := "-"
	if monitor.HTTPStatusCode != nil {
		httpStatusStr = fmt.Sprintf("%d", *monitor.HTTPStatusCode)
	}

	responseTimeStr := "0ms"
	if monitor.ResponseTimeMS != nil {
		responseTimeStr = fmt.Sprintf("%dms", *monitor.ResponseTimeMS)
	}

	checkedAtStr := "-"
	if monitor.LastCheckedAt != nil {
		checkedAtStr = monitor.LastCheckedAt.Local().Format("2006-01-02 15:04:05 MST")
	}

	statusColor := "#16a34a" // Green for UP
	if monitor.CurrentStatus == "DOWN" {
		statusColor = "#dc2626" // Red for DOWN
	}

	body := fmt.Sprintf(`
<div style="font-family: sans-serif; padding: 25px; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 8px;">
	<h2 style="color: #6366f1; margin-top: 0; font-size: 20px;">✅ Monitoring Started — %s</h2>
	<p style="color: #4b5563; font-size: 15px;">Monitoring has been successfully enabled.</p>
	<table style="width: 100%%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
		<tr style="border-bottom: 1px solid #e2e8f0;">
			<td style="padding: 10px 0; font-weight: bold; color: #4b5563; width: 180px;">Website</td>
			<td style="padding: 10px 0; color: #1f2937;">%s</td>
		</tr>
		<tr style="border-bottom: 1px solid #e2e8f0;">
			<td style="padding: 10px 0; font-weight: bold; color: #4b5563;">URL</td>
			<td style="padding: 10px 0; color: #1f2937;"><a href="%s" style="color: #2563eb; text-decoration: none;">%s</a></td>
		</tr>
		<tr style="border-bottom: 1px solid #e2e8f0;">
			<td style="padding: 10px 0; font-weight: bold; color: #4b5563;">Current Status</td>
			<td style="padding: 10px 0; color: %s; font-weight: bold;">%s</td>
		</tr>
		<tr style="border-bottom: 1px solid #e2e8f0;">
			<td style="padding: 10px 0; font-weight: bold; color: #4b5563;">HTTP Status</td>
			<td style="padding: 10px 0; color: #1f2937;">%s</td>
		</tr>
		<tr style="border-bottom: 1px solid #e2e8f0;">
			<td style="padding: 10px 0; font-weight: bold; color: #4b5563;">Response Time</td>
			<td style="padding: 10px 0; color: #1f2937;">%s</td>
		</tr>
		<tr style="border-bottom: 1px solid #e2e8f0;">
			<td style="padding: 10px 0; font-weight: bold; color: #4b5563;">Checked At</td>
			<td style="padding: 10px 0; color: #1f2937;">%s</td>
		</tr>
		<tr style="border-bottom: 1px solid #e2e8f0;">
			<td style="padding: 10px 0; font-weight: bold; color: #4b5563;">Region</td>
			<td style="padding: 10px 0; color: #1f2937;">%s</td>
		</tr>
		<tr style="border-bottom: 1px solid #e2e8f0;">
			<td style="padding: 10px 0; font-weight: bold; color: #4b5563;">Monitoring Interval</td>
			<td style="padding: 10px 0; color: #1f2937;">%d seconds</td>
		</tr>
	</table>
	<p style="color: #4b5563; font-size: 14px;">You will receive an email whenever this website changes between UP and DOWN.</p>
	<div style="margin-top: 25px;">
		<a href="%s/dashboard" style="display: inline-block; padding: 12px 24px; color: #ffffff; background-color: #6366f1; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px;">Open Dashboard</a>
	</div>
	<hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
	<p style="font-size: 11px; color: #64748b; margin-bottom: 0;">This email was sent from your Website Monitoring instance at <a href="%s" style="color: #6366f1; text-decoration: none; font-weight: bold;">%s</a>.</p>
</div>
	`, monitor.Name, monitor.Name, monitor.URL, monitor.URL, statusColor, monitor.CurrentStatus, httpStatusStr, responseTimeStr, checkedAtStr, monitor.MonitoringRegion, monitor.CheckInterval, strings.TrimSuffix(frontendURL, "/"), strings.TrimSuffix(frontendURL, "/"), strings.TrimSuffix(frontendURL, "/"))

	return subject, body
}

func buildGlobalOnboardingEmail(monitors []model.Monitor, frontendURL string) (string, string) {
	subject := "✅ Website Monitoring Alert Subscription Activated"

	var tableRows strings.Builder
	totalMonitors := len(monitors)
	upCount := 0
	downCount := 0

	for _, monitor := range monitors {
		statusColor := "#16a34a"
		if monitor.CurrentStatus == "DOWN" {
			statusColor = "#dc2626"
			downCount++
		} else if monitor.CurrentStatus == "UP" {
			upCount++
		}

		httpCodeStr := "-"
		if monitor.HTTPStatusCode != nil {
			httpCodeStr = fmt.Sprintf("%d", *monitor.HTTPStatusCode)
		}

		responseTimeStr := "0ms"
		if monitor.ResponseTimeMS != nil {
			responseTimeStr = fmt.Sprintf("%dms", *monitor.ResponseTimeMS)
		}

		lastCheckStr := formatLastCheck(monitor.LastCheckedAt)

		tableRows.WriteString(fmt.Sprintf(`
			<tr style="border-bottom: 1px solid #e2e8f0;">
				<td style="padding: 12px 10px; font-weight: bold; color: #1f2937;">%s</td>
				<td style="padding: 12px 10px; color: %s; font-weight: bold;">%s</td>
				<td style="padding: 12px 10px; color: #4b5563;">%s</td>
				<td style="padding: 12px 10px; color: #4b5563;">%s</td>
				<td style="padding: 12px 10px; color: #4b5563;">%s</td>
			</tr>
		`, monitor.Name, statusColor, monitor.CurrentStatus, httpCodeStr, responseTimeStr, lastCheckStr))
	}

	if totalMonitors == 0 {
		tableRows.WriteString(`
			<tr>
				<td colspan="5" style="padding: 20px; text-align: center; color: #64748b;">No websites are currently being monitored.</td>
			</tr>
		`)
	}

	body := fmt.Sprintf(`
<div style="font-family: sans-serif; padding: 25px; max-width: 700px; border: 1px solid #e2e8f0; border-radius: 8px;">
	<h2 style="color: #6366f1; margin-top: 0; font-size: 20px;">Welcome to Website Monitoring</h2>
	<p style="color: #4b5563; font-size: 15px;">Your email has been successfully subscribed to Website Monitoring.</p>
	<p style="color: #4b5563; font-size: 15px;">You will receive notifications whenever any monitored website changes status.</p>
	<p style="color: #4b5563; font-size: 15px; margin-bottom: 20px;">Below is the current health status of every monitored website.</p>
	
	<table style="width: 100%%; border-collapse: collapse; margin: 20px 0; font-size: 14px; text-align: left;">
		<thead>
			<tr style="border-bottom: 2px solid #e2e8f0; background-color: #f8fafc;">
				<th style="padding: 10px; color: #475569;">Website</th>
				<th style="padding: 10px; color: #475569;">Current Status</th>
				<th style="padding: 10px; color: #475569;">HTTP Code</th>
				<th style="padding: 10px; color: #475569;">Response Time</th>
				<th style="padding: 10px; color: #475569;">Last Check</th>
			</tr>
		</thead>
		<tbody>
			%s
		</tbody>
	</table>
	
	<div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 20px 0; font-size: 14px; border: 1px solid #e2e8f0;">
		<p style="margin: 4px 0; color: #475569;"><strong>Total Monitors:</strong> %d</p>
		<p style="margin: 4px 0; color: #16a34a;"><strong>UP:</strong> %d</p>
		<p style="margin: 4px 0; color: #dc2626;"><strong>DOWN:</strong> %d</p>
	</div>

	<div style="margin-top: 25px;">
		<a href="%s/dashboard" style="display: inline-block; padding: 12px 24px; color: #ffffff; background-color: #6366f1; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; margin-right: 12px;">Open Dashboard</a>
		<a href="%s/dashboard" style="display: inline-block; padding: 12px 24px; color: #475569; background-color: #f1f5f9; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px;">Notification Settings</a>
	</div>
	<hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
	<p style="font-size: 11px; color: #64748b; margin-bottom: 0;">This email was sent from your Website Monitoring instance at <a href="%s" style="color: #6366f1; text-decoration: none; font-weight: bold;">%s</a>.</p>
</div>
	`, tableRows.String(), totalMonitors, upCount, downCount, strings.TrimSuffix(frontendURL, "/"), strings.TrimSuffix(frontendURL, "/"), strings.TrimSuffix(frontendURL, "/"), strings.TrimSuffix(frontendURL, "/"))

	return subject, body
}

func formatLastCheck(t *time.Time) string {
	if t == nil {
		return "Never checked"
	}
	d := time.Since(*t)
	if d < time.Second {
		return "Just now"
	}
	d = d.Round(time.Second)
	if d < time.Minute {
		return fmt.Sprintf("%d seconds ago", int(d.Seconds()))
	}
	if d < time.Hour {
		return fmt.Sprintf("%d minutes ago", int(d.Minutes()))
	}
	return t.Local().Format("15:04:05 MST")
}
