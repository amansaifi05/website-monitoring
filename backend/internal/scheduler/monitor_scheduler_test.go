package scheduler

import (
	"context"
	"sync"
	"testing"
	"time"

	"websage/backend/internal/model"
)

// Mock SettingsService
type mockSettingsService struct {
	concurrentChecks int
}

func (s *mockSettingsService) Get(ctx context.Context) (model.AppSettings, error) {
	return model.AppSettings{
		MaxConcurrentChecks: s.concurrentChecks,
	}, nil
}
func (s *mockSettingsService) Update(ctx context.Context, request model.SettingsRequest) (model.AppSettings, error) {
	return model.AppSettings{}, nil
}
func (s *mockSettingsService) GetNotificationSettings(ctx context.Context) (model.NotificationSettings, error) {
	return model.NotificationSettings{}, nil
}
func (s *mockSettingsService) UpdateNotificationSettings(ctx context.Context, settings model.NotificationSettings) (model.NotificationSettings, error) {
	return model.NotificationSettings{}, nil
}

// Mock MonitorRepository
type mockMonitorRepository struct {
	mu           sync.Mutex
	dueLimit     int
	monitors     []model.Monitor
	records      map[string]int
}

func (r *mockMonitorRepository) GetDueMonitors(ctx context.Context, limit int) ([]model.Monitor, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.dueLimit = limit
	
	// Slice to the requested limit
	if limit > len(r.monitors) {
		limit = len(r.monitors)
	}
	return r.monitors[:limit], nil
}

func (r *mockMonitorRepository) RecordCheck(ctx context.Context, monitorID string, h model.HealthResult, checkedAt time.Time, intervalSeconds int) (model.Monitor, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.records[monitorID]++
	return model.Monitor{ID: monitorID}, nil
}

// Mock HealthService
type mockHealthService struct{}

func (h *mockHealthService) Evaluate(ctx context.Context, m model.Monitor) (model.HealthResult, error) {
	return model.HealthResult{OverallStatus: "UP"}, nil
}

// Dummy functions to satisfy MonitorRepository interface
func (r *mockMonitorRepository) Create(ctx context.Context, m model.Monitor) (model.Monitor, error) { return model.Monitor{}, nil }
func (r *mockMonitorRepository) GetByID(ctx context.Context, id string) (model.Monitor, error) { return model.Monitor{}, nil }
func (r *mockMonitorRepository) Update(ctx context.Context, id string, m model.Monitor) (model.Monitor, error) { return model.Monitor{}, nil }
func (r *mockMonitorRepository) Delete(ctx context.Context, id string) error { return nil }
func (r *mockMonitorRepository) GetDueMonitorsForRegion(ctx context.Context, region string, limit int) ([]model.Monitor, error) { return nil, nil }
func (r *mockMonitorRepository) List(ctx context.Context) ([]model.Monitor, error) { return nil, nil }
func (r *mockMonitorRepository) RecordCheckForRegion(ctx context.Context, monitorID string, h model.HealthResult, checkedAt time.Time, intervalSeconds int, region string) (model.Monitor, error) { return model.Monitor{}, nil }
func (r *mockMonitorRepository) UpdateNotificationStatus(ctx context.Context, id string, lastSentAt *time.Time, lastType *string, nextReminderAt *time.Time, reminderInterval int, lastRecoveryAt *time.Time) error { return nil }
func (r *mockMonitorRepository) GetLastChecksStatus(ctx context.Context, monitorID string, limit int) ([]string, error) { return nil, nil }
func (r *mockMonitorRepository) GetStats(ctx context.Context) (model.DashboardStats, error) { return model.DashboardStats{}, nil }
func (r *mockMonitorRepository) GetActivity(ctx context.Context, page, perPage int) (model.PaginatedActivityResponse, error) { return model.PaginatedActivityResponse{}, nil }

// Mock NotificationService
type mockNotificationService struct{}

func (n *mockNotificationService) EvaluateCheck(ctx context.Context, m model.Monitor, h model.HealthResult, checkedAt time.Time) error {
	return nil
}
func (n *mockNotificationService) SendTestEmail(ctx context.Context, settings model.NotificationSettings, testEmail string) error {
	return nil
}
func (n *mockNotificationService) ListRecipients(ctx context.Context) ([]model.Recipient, error) {
	return nil, nil
}
func (n *mockNotificationService) AddRecipient(ctx context.Context, email string) (model.Recipient, error) {
	return model.Recipient{}, nil
}
func (n *mockNotificationService) DeleteRecipient(ctx context.Context, id string) error {
	return nil
}
func (n *mockNotificationService) GetHistory(ctx context.Context, limit int) ([]model.EmailHistoryItem, error) {
	return nil, nil
}
func (n *mockNotificationService) GetNotificationSettings(ctx context.Context) (model.NotificationSettings, error) {
	return model.NotificationSettings{}, nil
}
func (n *mockNotificationService) UpdateNotificationSettings(ctx context.Context, settings model.NotificationSettings) (model.NotificationSettings, error) {
	return model.NotificationSettings{}, nil
}

func TestSchedulerBatching_LimitTwo(t *testing.T) {
	ctx := context.Background()

	// 1. Setup mock data: 4 monitors are currently due for check
	monitors := []model.Monitor{
		{ID: "mon-1", Name: "Mon 1", Enabled: true},
		{ID: "mon-2", Name: "Mon 2", Enabled: true},
		{ID: "mon-3", Name: "Mon 3", Enabled: true},
		{ID: "mon-4", Name: "Mon 4", Enabled: true},
	}

	mockSettings := &mockSettingsService{concurrentChecks: 2} // Limit set to 2!
	mockMonitors := &mockMonitorRepository{
		monitors: monitors,
		records:  make(map[string]int),
	}
	mockHealth := &mockHealthService{}
	mockNotifs := &mockNotificationService{}

	scheduler := NewMonitorScheduler(mockMonitors, mockSettings, mockNotifs, mockHealth, 5*time.Second)

	// 2. Run the scheduler batch
	scheduler.runBatch(ctx)

	// 3. Verify that the due limit requested is exactly 2
	if mockMonitors.dueLimit != 2 {
		t.Errorf("Expected GetDueMonitors limit query parameter to be 2, got %d", mockMonitors.dueLimit)
	}

	// 4. Verify that exactly 2 monitors were checked and updated in this batch
	checkedCount := len(mockMonitors.records)
	if checkedCount != 2 {
		t.Errorf("Expected exactly 2 monitors to be checked in this batch, got %d", checkedCount)
	}

	// Ensure the checked monitors are the first two (since limit was 2)
	if mockMonitors.records["mon-1"] != 1 || mockMonitors.records["mon-2"] != 1 {
		t.Errorf("Expected mon-1 and mon-2 to be checked, got records: %v", mockMonitors.records)
	}

	if mockMonitors.records["mon-3"] > 0 || mockMonitors.records["mon-4"] > 0 {
		t.Errorf("Expected mon-3 and mon-4 not to be checked in this batch, got records: %v", mockMonitors.records)
	}
}
