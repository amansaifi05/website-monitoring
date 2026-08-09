package scheduler

import (
	"context"
	"fmt"
	"log"
	"strings"
	"time"

	"websage/backend/internal/model"
	"websage/backend/internal/repository"
	"websage/backend/internal/service"
)

type NotificationWorker struct {
	repo        repository.NotificationRepository
	settings    service.SettingsService
	monitors    repository.MonitorRepository
	tick        time.Duration
	frontendURL string
}

func NewNotificationWorker(
	repo repository.NotificationRepository,
	settings service.SettingsService,
	monitors repository.MonitorRepository,
	tick time.Duration,
	frontendURL string,
) *NotificationWorker {
	return &NotificationWorker{
		repo:        repo,
		settings:    settings,
		monitors:    monitors,
		tick:        tick,
		frontendURL: frontendURL,
	}
}

func (w *NotificationWorker) Start(ctx context.Context) {
	go func() {
		w.runQueue(ctx)

		ticker := time.NewTicker(w.tick)
		defer ticker.Stop()

		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				w.runQueue(ctx)
			}
		}
	}()
}

func (w *NotificationWorker) runQueue(ctx context.Context) {
	globalSettings, err := w.settings.GetNotificationSettings(ctx)
	if err != nil {
		log.Printf("notification worker settings query error: %v", err)
		return
	}

	if !globalSettings.EmailNotificationsEnabled || globalSettings.SMTPHost == "" {
		return
	}

	pending, err := w.repo.GetPendingNotifications(ctx, 20)
	if err != nil {
		log.Printf("notification worker pending fetch error: %v", err)
		return
	}
	if len(pending) == 0 {
		return
	}

	// Group by recipient
	byRecipient := make(map[string][]model.EmailHistoryItem)
	for _, item := range pending {
		recipient := strings.TrimSpace(strings.ToLower(item.Recipient))
		byRecipient[recipient] = append(byRecipient[recipient], item)
	}

	for recipient, items := range byRecipient {
		select {
		case <-ctx.Done():
			return
		default:
		}

		var downs []model.EmailHistoryItem
		var recoveries []model.EmailHistoryItem
		var others []model.EmailHistoryItem

		for _, item := range items {
			if item.EmailType == "DOWN" {
				downs = append(downs, item)
			} else if item.EmailType == "RECOVERY" {
				recoveries = append(recoveries, item)
			} else {
				others = append(others, item)
			}
		}

		if len(downs) > 1 {
			w.sendGroupedEmails(ctx, recipient, downs, "DOWN", globalSettings)
		} else if len(downs) == 1 {
			others = append(others, downs[0])
		}

		if len(recoveries) > 1 {
			w.sendGroupedEmails(ctx, recipient, recoveries, "RECOVERY", globalSettings)
		} else if len(recoveries) == 1 {
			others = append(others, recoveries[0])
		}

		for _, item := range others {
			w.processNotification(ctx, item, globalSettings)
		}
	}
}

func (w *NotificationWorker) sendGroupedEmails(ctx context.Context, recipient string, items []model.EmailHistoryItem, groupType string, cfg model.NotificationSettings) {
	var subject string
	var body string
	
	if groupType == "DOWN" {
		subject = fmt.Sprintf("🚨 CRITICAL: Multiple Websites are DOWN (%d monitors affected)", len(items))
		
		var rowsHTML []string
		for _, item := range items {
			rowsHTML = append(rowsHTML, fmt.Sprintf(`
			<tr style="border-bottom: 1px solid #fee2e2;">
				<td style="padding: 10px 0; font-weight: bold; color: #1f2937;">%s</td>
				<td style="padding: 10px 0; color: #dc2626; font-weight: bold;">DOWN</td>
				<td style="padding: 10px 0; color: #4b5563;"><a href="%s" style="color: #2563eb; text-decoration: none;">%s</a></td>
				<td style="padding: 10px 0; color: #b91c1c;">%s</td>
			</tr>
			`, item.MonitorName, item.URL, item.URL, item.ErrorMessage))
		}
		
		body = fmt.Sprintf(`
		<div style="font-family: sans-serif; padding: 25px; max-width: 650px; border: 1px solid #fecaca; border-radius: 8px; background-color: #fef2f2;">
			<h2 style="color: #dc2626; margin-top: 0;">🚨 Multiple Websites are DOWN</h2>
			<p style="font-size: 16px; color: #1f2937;">Your monitoring system has consolidated multiple outage events:</p>
			<table style="width: 100%%; border-collapse: collapse; margin: 20px 0; text-align: left;">
				<thead>
					<tr style="border-bottom: 2px solid #fca5a5; color: #4b5563; font-size: 13px; text-transform: uppercase;">
						<th style="padding-bottom: 8px;">Monitor</th>
						<th style="padding-bottom: 8px;">Status</th>
						<th style="padding-bottom: 8px;">URL</th>
						<th style="padding-bottom: 8px;">Error</th>
					</tr>
				</thead>
				<tbody>
					%s
				</tbody>
			</table>
			<p style="font-size: 12px; color: #6b7280; margin-top: 25px;">
				Consolidated at %s. Please review the dashboard immediately.
			</p>
		</div>
		`, strings.Join(rowsHTML, "\n"), time.Now().Local().Format("2006-01-02 15:04:05 MST"))
	} else {
		subject = fmt.Sprintf("🟢 RECOVERY: Multiple Websites have Recovered (%d sites online)", len(items))
		
		var rowsHTML []string
		for _, item := range items {
			var durationStr string
			if item.IncidentStart != nil {
				var d time.Duration
				if item.IncidentEnd != nil {
					d = item.IncidentEnd.Sub(*item.IncidentStart)
				} else {
					d = time.Since(*item.IncidentStart)
				}
				durationStr = formatDuration(d)
			} else {
				durationStr = "Unknown"
			}
			rowsHTML = append(rowsHTML, fmt.Sprintf(`
			<tr style="border-bottom: 1px solid #dcfce7;">
				<td style="padding: 10px 0; font-weight: bold; color: #1f2937;">%s</td>
				<td style="padding: 10px 0; color: #16a34a; font-weight: bold;">UP</td>
				<td style="padding: 10px 0; color: #4b5563;"><a href="%s" style="color: #2563eb; text-decoration: none;">%s</a></td>
				<td style="padding: 10px 0; color: #16a34a;">%s</td>
			</tr>
			`, item.MonitorName, item.URL, item.URL, durationStr))
		}
		
		body = fmt.Sprintf(`
		<div style="font-family: sans-serif; padding: 25px; max-width: 650px; border: 1px solid #bbf7d0; border-radius: 8px; background-color: #f0fdf4;">
			<h2 style="color: #16a34a; margin-top: 0;">🟢 Multiple Websites Recovered</h2>
			<p style="font-size: 16px; color: #1f2937;">Services are back online and returning healthy checks:</p>
			<table style="width: 100%%; border-collapse: collapse; margin: 20px 0; text-align: left;">
				<thead>
					<tr style="border-bottom: 2px solid #86efac; color: #4b5563; font-size: 13px; text-transform: uppercase;">
						<th style="padding-bottom: 8px;">Monitor</th>
						<th style="padding-bottom: 8px;">Status</th>
						<th style="padding-bottom: 8px;">URL</th>
						<th style="padding-bottom: 8px;">Downtime Duration</th>
					</tr>
				</thead>
				<tbody>
					%s
				</tbody>
			</table>
			<p style="font-size: 12px; color: #6b7280; margin-top: 25px;">
				All services resolved successfully at %s.
			</p>
		</div>
		`, strings.Join(rowsHTML, "\n"), time.Now().Local().Format("2006-01-02 15:04:05 MST"))
	}

	err := service.SendSMTP(cfg, recipient, subject, body)
	var finalStatus string
	var errStr string
	if err != nil {
		finalStatus = "FAILED"
		errStr = err.Error()
	} else {
		finalStatus = "SENT"
	}

	for _, item := range items {
		_ = w.repo.UpdateStatus(ctx, item.ID, finalStatus, item.RetryCount, errStr)
	}
}

func (w *NotificationWorker) processNotification(ctx context.Context, item model.EmailHistoryItem, cfg model.NotificationSettings) {
	var monitor model.Monitor
	var err error

	if item.MonitorID != "" {
		monitor, err = w.monitors.GetByID(ctx, item.MonitorID)
		if err != nil {
			_ = w.repo.UpdateStatus(ctx, item.ID, "FAILED", cfg.RetryCount, fmt.Sprintf("Monitor not found: %v", err))
			return
		}

		if !monitor.Enabled {
			_ = w.repo.UpdateStatus(ctx, item.ID, "SENT", item.RetryCount, "Skipped: Monitor is disabled")
			return
		}

		if !monitor.EnableAlerts {
			_ = w.repo.UpdateStatus(ctx, item.ID, "SENT", item.RetryCount, "Skipped: Alerts disabled for this monitor")
			return
		}

		if item.EmailType == "DOWN" {
			if !cfg.SendDownAlerts {
				_ = w.repo.UpdateStatus(ctx, item.ID, "SENT", item.RetryCount, "Skipped: Global down alerts disabled")
				return
			}
		} else if item.EmailType == "RECOVERY" {
			if !cfg.SendRecoveryAlerts {
				_ = w.repo.UpdateStatus(ctx, item.ID, "SENT", item.RetryCount, "Skipped: Global recovery alerts disabled")
				return
			}
			if !monitor.RecoveryNotification {
				_ = w.repo.UpdateStatus(ctx, item.ID, "SENT", item.RetryCount, "Skipped: Recovery notification disabled for monitor")
				return
			}
		}
	}

	// Build subject and body based on the type
	var subject string
	var body string

	if item.Subject != "" && item.Body != "" {
		subject = item.Subject
		body = item.Body
	} else {
		appURL := cfg.FrontendURL
		if appURL == "" {
			appURL = w.frontendURL
		}
		dashboardURL := fmt.Sprintf("%s/dashboard", strings.TrimSuffix(appURL, "/"))
		settingsURL := fmt.Sprintf("%s/dashboard", strings.TrimSuffix(appURL, "/")) // Points to notifications settings panel

		var durationStr string
		if item.IncidentStart != nil {
			var d time.Duration
			if item.IncidentEnd != nil {
				d = item.IncidentEnd.Sub(*item.IncidentStart)
			} else {
				d = time.Since(*item.IncidentStart)
			}
			durationStr = formatDuration(d)
		} else {
			durationStr = "Unknown"
		}

		timeStr := item.CreatedAt.Local().Format("2006-01-02 15:04:05 MST")

		if item.EmailType == "DOWN" {
			subject = fmt.Sprintf("🔴 DOWN ALERT: %s", item.MonitorName)
			body = fmt.Sprintf(`
			<div style="font-family: sans-serif; padding: 25px; max-width: 600px; border: 1px solid #fecaca; border-radius: 8px; background-color: #fef2f2;">
				<h2 style="color: #dc2626; margin-top: 0; display: flex; align-items: center; gap: 8px;">
					🔴 %s is DOWN!
				</h2>
				<p style="font-size: 16px; color: #1f2937;">Your monitor detected an outage for this service.</p>
				<table style="width: 100%%; border-collapse: collapse; margin: 20px 0;">
					<tr style="border-bottom: 1px solid #fee2e2;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">URL:</td>
						<td style="padding: 8px 0; color: #1f2937;"><a href="%s" style="color: #2563eb; text-decoration: none;">%s</a></td>
					</tr>
					<tr style="border-bottom: 1px solid #fee2e2;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Status:</td>
						<td style="padding: 8px 0; color: #dc2626; font-weight: bold;">DOWN</td>
					</tr>
					<tr style="border-bottom: 1px solid #fee2e2;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Checked At:</td>
						<td style="padding: 8px 0; color: #1f2937;">%s</td>
					</tr>
					<tr style="border-bottom: 1px solid #fee2e2;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Error:</td>
						<td style="padding: 8px 0; color: #dc2626;">%s</td>
					</tr>
					<tr style="border-bottom: 1px solid #fee2e2;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Downtime Started:</td>
						<td style="padding: 8px 0; color: #1f2937;">%s</td>
					</tr>
				</table>
				<div style="margin-top: 25px;">
					<a href="%s" style="display: inline-block; padding: 12px 24px; color: #ffffff; background-color: #dc2626; text-decoration: none; border-radius: 6px; font-weight: bold;">View Dashboard</a>
				</div>
				<hr style="border: 0; border-top: 1px solid #fee2e2; margin: 25px 0;" />
				<p style="font-size: 12px; color: #6b7280; margin-bottom: 0;">
					You are receiving this because you subscribed to alerts for %s.<br />
					Manage email preferences: <a href="%s" style="color: #2563eb; text-decoration: none;">Alert Settings</a>
				</p>
			</div>
		`, item.MonitorName, item.URL, item.URL, timeStr, item.ErrorMessage, item.IncidentStart.Local().Format("15:04:05 MST"), dashboardURL, item.MonitorName, settingsURL)
		} else if item.EmailType == "RECOVERY" {
			subject = fmt.Sprintf("🟢 RECOVERY: %s is UP!", item.MonitorName)
			body = fmt.Sprintf(`
			<div style="font-family: sans-serif; padding: 25px; max-width: 600px; border: 1px solid #bbf7d0; border-radius: 8px; background-color: #f0fdf4;">
				<h2 style="color: #16a34a; margin-top: 0; display: flex; align-items: center; gap: 8px;">
					🟢 %s has recovered!
				</h2>
				<p style="font-size: 16px; color: #1f2937;">Your service is back online and returning healthy checks.</p>
				<table style="width: 100%%; border-collapse: collapse; margin: 20px 0;">
					<tr style="border-bottom: 1px solid #dcfce7;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">URL:</td>
						<td style="padding: 8px 0; color: #1f2937;"><a href="%s" style="color: #2563eb; text-decoration: none;">%s</a></td>
					</tr>
					<tr style="border-bottom: 1px solid #dcfce7;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Status:</td>
						<td style="padding: 8px 0; color: #16a34a; font-weight: bold;">UP</td>
					</tr>
					<tr style="border-bottom: 1px solid #dcfce7;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Recovered At:</td>
						<td style="padding: 8px 0; color: #1f2937;">%s</td>
					</tr>
					<tr style="border-bottom: 1px solid #dcfce7;">
						<td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Total Downtime:</td>
						<td style="padding: 8px 0; color: #16a34a; font-weight: bold;">%s</td>
					</tr>
				</table>
				<div style="margin-top: 25px;">
					<a href="%s" style="display: inline-block; padding: 12px 24px; color: #ffffff; background-color: #16a34a; text-decoration: none; border-radius: 6px; font-weight: bold;">View Dashboard</a>
				</div>
				<hr style="border: 0; border-top: 1px solid #dcfce7; margin: 25px 0;" />
				<p style="font-size: 12px; color: #6b7280; margin-bottom: 0;">
					You are receiving this because you subscribed to alerts for %s.<br />
					Manage email preferences: <a href="%s" style="color: #2563eb; text-decoration: none;">Alert Settings</a>
				</p>
			</div>
		`, item.MonitorName, item.URL, item.URL, timeStr, durationStr, dashboardURL, item.MonitorName, settingsURL)
		}
	}

	err = service.SendSMTP(cfg, item.Recipient, subject, body)
	if err != nil {
		retryCount := item.RetryCount + 1
		var status string
		if retryCount >= cfg.RetryCount {
			status = "FAILED"
		} else {
			status = "FAILED" // Keeps it in queue for retries
		}
		_ = w.repo.UpdateStatus(ctx, item.ID, status, retryCount, err.Error())
	} else {
		_ = w.repo.UpdateStatus(ctx, item.ID, "SENT", item.RetryCount, "")
	}
}

func formatDuration(d time.Duration) string {
	d = d.Round(time.Second)
	h := d / time.Hour
	d -= h * time.Hour
	m := d / time.Minute
	d -= m * time.Minute
	s := d / time.Second

	var parts []string
	if h > 0 {
		parts = append(parts, fmt.Sprintf("%d hours", h))
	}
	if m > 0 {
		parts = append(parts, fmt.Sprintf("%d minutes", m))
	}
	if s > 0 || len(parts) == 0 {
		parts = append(parts, fmt.Sprintf("%d seconds", s))
	}
	return strings.Join(parts, ", ")
}
