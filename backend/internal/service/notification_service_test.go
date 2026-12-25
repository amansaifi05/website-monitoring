package service

import (
	"context"
	"strings"
	"testing"
	"time"

	"websage/backend/internal/model"
)

// Mock SettingsService
type mockSettingsService struct {
	settings model.NotificationSettings
}

func (m *mockSettingsService) Get(ctx context.Context) (model.AppSettings, error) {
	return model.AppSettings{}, nil
}
func (m *mockSettingsService) Update(ctx context.Context, request model.SettingsRequest) (model.AppSettings, error) {
	return model.AppSettings{}, nil
}
func (m *mockSettingsService) GetNotificationSettings(ctx context.Context) (model.NotificationSettings, error) {
	return m.settings, nil
}
func (m *mockSettingsService) UpdateNotificationSettings(ctx context.Context, settings model.NotificationSettings) (model.NotificationSettings, error) {
	return settings, nil
}

// Mock IncidentRepository
type mockIncidentRepository struct {
	activeIncident *model.Incident
	createdCount   int
	resolvedCount  int
}

func (m *mockIncidentRepository) Create(ctx context.Context, monitorID string, errorMessage string) (model.Incident, error) {
	m.createdCount++
	inc := model.Incident{
		ID:           "inc-123",
		MonitorID:    monitorID,
		Status:       "OPEN",
		StartedAt:    time.Now().Add(-1 * time.Minute),
		ErrorMessage: errorMessage,
	}
	m.activeIncident = &inc
	return inc, nil
}
func (m *mockIncidentRepository) Resolve(ctx context.Context, id string) error {
	m.resolvedCount++
	if m.activeIncident != nil && m.activeIncident.ID == id {
		m.activeIncident = nil
	}
	return nil
}
func (m *mockIncidentRepository) GetActiveByMonitorID(ctx context.Context, monitorID string) (*model.Incident, error) {
	return m.activeIncident, nil
}
func (m *mockIncidentRepository) MarkAlertSent(ctx context.Context, id string) error {
	if m.activeIncident != nil && m.activeIncident.ID == id {
		m.activeIncident.AlertSent = true
	}
	return nil
}

// Mock RecipientRepository
type mockRecipientRepository struct {
	recipients []model.Recipient
}

func (m *mockRecipientRepository) List(ctx context.Context) ([]model.Recipient, error) {
	return m.recipients, nil
}
func (m *mockRecipientRepository) Create(ctx context.Context, email string) (model.Recipient, error) {
	return model.Recipient{}, nil
}
func (m *mockRecipientRepository) Delete(ctx context.Context, id string) error {
	return nil
}

// Mock NotificationRepository
type mockNotificationRepository struct {
	queued         []model.EmailHistoryItem
	slowNotifCount int
	sslNotifCount  int
	lastSentTime   *time.Time
}

func (m *mockNotificationRepository) QueueNotification(ctx context.Context, monitorID string, incidentID *string, recipient string, emailType string, subject string, body string) error {
	m.queued = append(m.queued, model.EmailHistoryItem{
		MonitorID: monitorID,
		Recipient: recipient,
		EmailType: emailType,
		Subject:   subject,
		Body:      body,
		CreatedAt: time.Now(),
	})
	return nil
}
func (m *mockNotificationRepository) RecordDelivery(ctx context.Context, recipient string, emailType string, subject string, body string, status string, errorMessage string) error {
	m.queued = append(m.queued, model.EmailHistoryItem{Recipient: recipient, EmailType: emailType, Status: status, ErrorMessage: errorMessage, Subject: subject, Body: body, CreatedAt: time.Now()})
	return nil
}
func (m *mockNotificationRepository) GetPendingNotifications(ctx context.Context, limit int) ([]model.EmailHistoryItem, error) {
	return nil, nil
}
func (m *mockNotificationRepository) UpdateStatus(ctx context.Context, id string, status string, retryCount int, errorMessage string) error {
	return nil
}
func (m *mockNotificationRepository) GetHistory(ctx context.Context, limit int) ([]model.EmailHistoryItem, error) {
	return nil, nil
}
func (m *mockNotificationRepository) GetLastSentTimeForMonitor(ctx context.Context, monitorID string) (*time.Time, error) {
	return m.lastSentTime, nil
}
func (m *mockNotificationRepository) HasSlowNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error) {
	return m.slowNotifCount > 0, nil
}
func (m *mockNotificationRepository) HasSSLWarningNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error) {
	return m.sslNotifCount > 0, nil
}
func (m *mockNotificationRepository) HasDNSWarningNotificationInLast24Hours(ctx context.Context, monitorID string) (bool, error) {
	return false, nil
}

// Mock MonitorRepository
type mockMonitorRepository struct {
	monitors         map[string]model.Monitor
	lastStatuses     []string
	lastSentAt       *time.Time
	lastType         *string
	nextReminderAt   *time.Time
	reminderInterval int
	lastRecoveryAt   *time.Time
}

func (m *mockMonitorRepository) Create(ctx context.Context, monitor model.Monitor) (model.Monitor, error) {
	return model.Monitor{}, nil
}
func (m *mockMonitorRepository) List(ctx context.Context) ([]model.Monitor, error) {
	return nil, nil
}
func (m *mockMonitorRepository) GetByID(ctx context.Context, id string) (model.Monitor, error) {
	return m.monitors[id], nil
}
func (m *mockMonitorRepository) Update(ctx context.Context, id string, monitor model.Monitor) (model.Monitor, error) {
	return model.Monitor{}, nil
}
func (m *mockMonitorRepository) Delete(ctx context.Context, id string) error {
	return nil
}
func (m *mockMonitorRepository) GetDueMonitors(ctx context.Context, limit int) ([]model.Monitor, error) {
	return nil, nil
}
func (m *mockMonitorRepository) RecordCheck(ctx context.Context, monitorID string, h model.HealthResult, checkedAt time.Time, intervalSeconds int) (model.Monitor, error) {
	mon := m.monitors[monitorID]

	// Implement state count changes
	if mon.CurrentStatus == "PENDING" {
		mon.CurrentStatus = h.OverallStatus
		mon.LastStateChangeAt = &checkedAt
		if h.OverallStatus == "DOWN" {
			mon.ConsecutiveFailures = 1
			mon.ConsecutiveSuccesses = 0
		} else if h.OverallStatus == "UP" {
			mon.ConsecutiveSuccesses = 1
			mon.ConsecutiveFailures = 0
		}
	} else if h.OverallStatus == "DOWN" {
		mon.ConsecutiveFailures++
		mon.ConsecutiveSuccesses = 0
		if mon.CurrentStatus != "DOWN" && mon.ConsecutiveFailures >= 1 {
			mon.CurrentStatus = "DOWN"
			mon.LastStateChangeAt = &checkedAt
		}
	} else if h.OverallStatus == "UP" {
		mon.ConsecutiveSuccesses++
		mon.ConsecutiveFailures = 0
		if mon.CurrentStatus != "UP" && mon.ConsecutiveSuccesses >= 1 {
			mon.CurrentStatus = "UP"
			mon.LastStateChangeAt = &checkedAt
		}
	}

	m.monitors[monitorID] = mon
	return mon, nil
}
func (m *mockMonitorRepository) GetLastChecksStatus(ctx context.Context, monitorID string, limit int) ([]string, error) {
	return m.lastStatuses, nil
}
func (m *mockMonitorRepository) GetStats(ctx context.Context) (model.DashboardStats, error) {
	return model.DashboardStats{}, nil
}
func (m *mockMonitorRepository) GetActivity(ctx context.Context, page, perPage int) (model.PaginatedActivityResponse, error) {
	return model.PaginatedActivityResponse{}, nil
}
func (m *mockMonitorRepository) UpdateNotificationStatus(ctx context.Context, id string, lastSentAt *time.Time, lastType *string, nextReminderAt *time.Time, reminderInterval int, lastRecoveryAt *time.Time) error {
	m.lastSentAt = lastSentAt
	m.lastType = lastType
	m.nextReminderAt = nextReminderAt
	m.reminderInterval = reminderInterval
	m.lastRecoveryAt = lastRecoveryAt

	mon := m.monitors[id]
	mon.LastNotificationSentAt = lastSentAt
	mon.LastNotificationType = lastType
	mon.NextReminderAt = nextReminderAt
	mon.ReminderIntervalMins = reminderInterval
	mon.LastRecoveryNotificationAt = lastRecoveryAt
	m.monitors[id] = mon
	return nil
}

// Mock SlowResponseRepository
type mockSlowResponseRepository struct{}

func (m *mockSlowResponseRepository) CreateEvent(ctx context.Context, monitorID string, responseTimeMS int, thresholdMS int, checkedAt time.Time, notificationSent bool) error {
	return nil
}

func TestEvaluateCheck_ConsecutiveChecksAndCooldown(t *testing.T) {
	ctx := context.Background()

	// Initial monitor setups
	mon := model.Monitor{
		ID:                       "mon-1",
		Name:                     "Test Monitor",
		URL:                      "https://example.com",
		Enabled:                  true,
		EnableAlerts:             true,
		AlertEmail:               "owner@example.com",
		CurrentStatus:            "UP",
		ConsecutiveFailures:      0,
		ConsecutiveSuccesses:     0,
		NotificationCooldownMins: 30,
		ReminderIntervalMins:     30,
		AlertLevel:               "HIGH",
		RecoveryNotification:     true,
	}

	settings := model.NotificationSettings{
		EmailNotificationsEnabled: true,
		SendDownAlerts:            true,
		SendRecoveryAlerts:        true,
	}

	mockSettings := &mockSettingsService{settings: settings}
	mockIncidents := &mockIncidentRepository{}
	mockRecipients := &mockRecipientRepository{
		recipients: []model.Recipient{
			{ID: "rec-1", Email: "team1@example.com"},
			{ID: "rec-2", Email: "team2@example.com"},
		},
	}
	mockNotifs := &mockNotificationRepository{}
	mockMonitors := &mockMonitorRepository{
		monitors: map[string]model.Monitor{
			"mon-1": mon,
		},
	}
	mockSlow := &mockSlowResponseRepository{}

	svc := NewNotificationService(mockSettings, mockIncidents, mockRecipients, mockNotifs, mockMonitors, mockSlow, nil, "http://localhost:3000")

	checkedAt := time.Now().UTC()

	// 1. First failure check -> should immediately declare DOWN and send alert
	res1 := model.HealthResult{OverallStatus: "DOWN"}
	updatedMon, _ := mockMonitors.RecordCheck(ctx, "mon-1", res1, checkedAt, 60)
	if updatedMon.CurrentStatus != "DOWN" {
		t.Errorf("Expected status to become DOWN on first failure, got %s", updatedMon.CurrentStatus)
	}
	_ = svc.EvaluateCheck(ctx, updatedMon, res1, checkedAt)

	// Since escalation duration is 0, alert goes to alert_email (owner@example.com)
	if len(mockNotifs.queued) != 1 {
		t.Fatalf("Expected 1 DOWN alert queued, got %d", len(mockNotifs.queued))
	}
	if mockNotifs.queued[0].Recipient != "owner@example.com" {
		t.Errorf("Expected alert sent to owner@example.com, got %s", mockNotifs.queued[0].Recipient)
	}
	if mockNotifs.queued[0].EmailType != "DOWN" {
		t.Errorf("Expected alert type DOWN, got %s", mockNotifs.queued[0].EmailType)
	}

	// Clear queued alerts for next checks
	mockNotifs.queued = nil

	// 2. Check cooldown: Second failure check should NOT send another email because cooldown is 30 mins
	updatedMon, _ = mockMonitors.RecordCheck(ctx, "mon-1", res1, checkedAt, 60)
	_ = svc.EvaluateCheck(ctx, updatedMon, res1, checkedAt)
	if len(mockNotifs.queued) != 0 {
		t.Errorf("Expected no alert during cooldown window")
	}

	// 3. Test recovery successes
	res2 := model.HealthResult{OverallStatus: "UP"}

	// First recovery check -> should immediately declare UP and send Recovery alert
	updatedMon, _ = mockMonitors.RecordCheck(ctx, "mon-1", res2, checkedAt, 60)
	if updatedMon.CurrentStatus != "UP" {
		t.Errorf("Expected status to become UP on first success, got %s", updatedMon.CurrentStatus)
	}
	_ = svc.EvaluateCheck(ctx, updatedMon, res2, checkedAt)

	// Recovery goes to all team members and owner
	if len(mockNotifs.queued) < 2 {
		t.Fatalf("Expected recovery alerts queued, got %d", len(mockNotifs.queued))
	}
}

func TestEvaluateCheck_EscalationAndReminders(t *testing.T) {
	ctx := context.Background()

	// Initial monitor setups (DOWN, initial alert already sent)
	mon := model.Monitor{
		ID:                       "mon-2",
		Name:                     "Test Esc Monitor",
		URL:                      "https://example.com",
		Enabled:                  true,
		EnableAlerts:             true,
		AlertEmail:               "owner@example.com",
		CurrentStatus:            "DOWN",
		ConsecutiveFailures:      3,
		NotificationCooldownMins: 30,
		ReminderIntervalMins:     30,
		AlertLevel:               "CRITICAL",
		RecoveryNotification:     true,
		LastNotificationType:     pointer("DOWN"),
	}

	now := time.Now().UTC()
	mon.LastNotificationSentAt = &now
	nextReminder := now.Add(30 * time.Minute)
	mon.NextReminderAt = &nextReminder

	settings := model.NotificationSettings{
		EmailNotificationsEnabled: true,
		SendDownAlerts:            true,
	}

	mockSettings := &mockSettingsService{settings: settings}
	mockIncidents := &mockIncidentRepository{
		activeIncident: &model.Incident{
			ID:        "inc-2",
			MonitorID: "mon-2",
			Status:    "OPEN",
			StartedAt: now.Add(-60 * time.Minute), // Down for 1 hour already
			AlertSent: true,
		},
	}
	mockRecipients := &mockRecipientRepository{
		recipients: []model.Recipient{
			{ID: "rec-1", Email: "team1@example.com"},
		},
	}
	mockNotifs := &mockNotificationRepository{}
	mockMonitors := &mockMonitorRepository{
		monitors: map[string]model.Monitor{
			"mon-2": mon,
		},
	}
	mockSlow := &mockSlowResponseRepository{}

	svc := NewNotificationService(mockSettings, mockIncidents, mockRecipients, mockNotifs, mockMonitors, mockSlow, nil, "http://localhost:3000")

	// Simulate check occurring AFTER next_reminder_at (e.g. 31 minutes later)
	checkTime := now.Add(31 * time.Minute)
	res := model.HealthResult{OverallStatus: "DOWN"}

	updatedMon, _ := mockMonitors.RecordCheck(ctx, "mon-2", res, checkTime, 60)
	_ = svc.EvaluateCheck(ctx, updatedMon, res, checkTime)

	// Since down time is 1 hour, it should escalate to team1@example.com and owner@example.com
	if len(mockNotifs.queued) < 2 {
		t.Fatalf("Expected escalated reminder alerts, got %d queued", len(mockNotifs.queued))
	}

	hasOwner := false
	hasTeam := false
	for _, item := range mockNotifs.queued {
		if item.Recipient == "owner@example.com" {
			hasOwner = true
		}
		if item.Recipient == "team1@example.com" {
			hasTeam = true
		}
		if item.EmailType != "REMINDER" {
			t.Errorf("Expected email type to be REMINDER, got %s", item.EmailType)
		}
		if !strings.Contains(item.Subject, "REMINDER") {
			t.Errorf("Expected subject to indicate REMINDER, got %s", item.Subject)
		}
	}

	if !hasOwner || !hasTeam {
		t.Errorf("Expected both owner and team notified on 1h escalation reminder")
	}
}

func pointer(s string) *string {
	return &s
}

func TestCalculateNextReminder_Presets(t *testing.T) {
	startedAt := time.Now().UTC()

	tests := []struct {
		preset   string
		now      time.Time
		expected string
	}{
		{"critical", startedAt.Add(2 * time.Minute), "5-minute reminder"},
		{"critical", startedAt.Add(6 * time.Minute), "15-minute reminder"},
		{"critical", startedAt.Add(20 * time.Minute), "30-minute reminder"},
		{"business", startedAt.Add(10 * time.Minute), "15-minute reminder"},
		{"business", startedAt.Add(20 * time.Minute), "30-minute reminder"},
		{"development", startedAt.Add(30 * time.Minute), "60-minute reminder"},
		{"default", startedAt.Add(10 * time.Minute), "30-minute reminder"},
	}

	for _, tc := range tests {
		nextT, label := CalculateNextReminder(tc.preset, 30, startedAt, tc.now)
		if !strings.Contains(label, tc.expected) {
			t.Errorf("For preset %s at offset %s, expected %s, got label %s (next time %s)", tc.preset, tc.now.Sub(startedAt), tc.expected, label, nextT)
		}
	}
}

func TestCalculateNextReminder_CustomDefault(t *testing.T) {
	startedAt := time.Now().UTC()
	customReminder := 45 // 45 minutes

	// First offset check
	nextT, label := CalculateNextReminder("default", customReminder, startedAt, startedAt.Add(10*time.Minute))
	_ = nextT
	expected := "45-minute reminder"
	if !strings.Contains(label, expected) {
		t.Errorf("Expected label to contain %s, got %s", expected, label)
	}

	// Double offset check
	nextT2, label2 := CalculateNextReminder("default", customReminder, startedAt, startedAt.Add(50*time.Minute))
	_ = nextT2
	expected2 := "90-minute reminder"
	if !strings.Contains(label2, expected2) {
		t.Errorf("Expected label to contain %s, got %s", expected2, label2)
	}
}

func TestCalculateNextReminder_Custom90Mins(t *testing.T) {
	startedAt := time.Now().UTC()
	customReminder := 90 // 90 minutes (1.5 hours)

	tests := []struct {
		offset   time.Duration
		expected string
	}{
		{10 * time.Minute, "90-minute reminder"},
		{100 * time.Minute, "180-minute reminder"},
		{200 * time.Minute, "540-minute reminder"},
		{600 * time.Minute, "1080-minute reminder"},
		{1200 * time.Minute, "2160-minute reminder"},
		{2900 * time.Minute, "Day 3 reminder"},
	}

	for _, tc := range tests {
		_, label := CalculateNextReminder("default", customReminder, startedAt, startedAt.Add(tc.offset))
		if !strings.Contains(label, tc.expected) {
			t.Errorf("For offset %s, expected %s, got label %s", tc.offset, tc.expected, label)
		}
	}
}

func TestEvaluateCheck_PresetEscalation(t *testing.T) {
	ctx := context.Background()

	// Initial monitor setups (DOWN, initial alert already sent, critical preset)
	mon := model.Monitor{
		ID:                       "mon-critical-esc",
		Name:                     "Test Critical Esc Monitor",
		URL:                      "https://critical.example.com",
		Enabled:                  true,
		EnableAlerts:             true,
		AlertEmail:               "owner@example.com",
		CurrentStatus:            "DOWN",
		ConsecutiveFailures:      3,
		NotificationCooldownMins: 5,
		ReminderIntervalMins:     5,
		AlertLevel:               "HIGH",
		AlertPreset:              "critical", // Critical preset!
		RecoveryNotification:     true,
		LastNotificationType:     pointer("DOWN"),
	}

	now := time.Now().UTC()
	mon.LastNotificationSentAt = &now
	nextReminder := now.Add(5 * time.Minute)
	mon.NextReminderAt = &nextReminder

	settings := model.NotificationSettings{
		EmailNotificationsEnabled: true,
		SendDownAlerts:            true,
	}

	mockSettings := &mockSettingsService{settings: settings}
	mockIncidents := &mockIncidentRepository{
		activeIncident: &model.Incident{
			ID:        "inc-crit",
			MonitorID: "mon-critical-esc",
			Status:    "OPEN",
			StartedAt: now.Add(-16 * time.Minute), // Down for 16 minutes already (critical escalation is 15 minutes!)
			AlertSent: true,
		},
	}
	mockRecipients := &mockRecipientRepository{
		recipients: []model.Recipient{
			{ID: "rec-1", Email: "team1@example.com"},
		},
	}
	mockNotifs := &mockNotificationRepository{}
	mockMonitors := &mockMonitorRepository{
		monitors: map[string]model.Monitor{
			"mon-critical-esc": mon,
		},
	}
	mockSlow := &mockSlowResponseRepository{}

	svc := NewNotificationService(mockSettings, mockIncidents, mockRecipients, mockNotifs, mockMonitors, mockSlow, nil, "http://localhost:3000")

	// Simulate check occurring after next_reminder_at
	checkTime := now.Add(6 * time.Minute)
	res := model.HealthResult{OverallStatus: "DOWN"}

	updatedMon, _ := mockMonitors.RecordCheck(ctx, "mon-critical-esc", res, checkTime, 60)
	_ = svc.EvaluateCheck(ctx, updatedMon, res, checkTime)

	// Since down time is 16 minutes (which is > 15 minutes critical escalation threshold),
	// it should escalate to team1@example.com AND owner@example.com.
	if len(mockNotifs.queued) < 2 {
		t.Fatalf("Expected escalated reminder alerts for critical preset, got %d queued", len(mockNotifs.queued))
	}
}
