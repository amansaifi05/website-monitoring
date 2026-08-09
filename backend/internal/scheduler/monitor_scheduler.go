package scheduler

import (
	"context"
	"log"
	"sync"
	"time"

	"websage/backend/internal/model"
	"websage/backend/internal/repository"
	"websage/backend/internal/service"
)

type MonitorScheduler struct {
	monitors      repository.MonitorRepository
	settings      service.SettingsService
	notifications service.NotificationService
	health        service.HealthService
	tick          time.Duration
}

func NewMonitorScheduler(monitors repository.MonitorRepository, settings service.SettingsService, notifications service.NotificationService, health service.HealthService, tick time.Duration) *MonitorScheduler {
	return &MonitorScheduler{
		monitors:      monitors,
		settings:      settings,
		notifications: notifications,
		health:        health,
		tick:          tick,
	}
}

func (s *MonitorScheduler) Start(ctx context.Context) {
	go func() {
		s.runBatch(ctx)

		ticker := time.NewTicker(s.tick)
		defer ticker.Stop()

		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				s.runBatch(ctx)
			}
		}
	}()
}

func (s *MonitorScheduler) runBatch(ctx context.Context) {
	settings, err := s.settings.Get(ctx)
	if err != nil {
		log.Printf("scheduler settings error: %v", err)
		return
	}

	limit := settings.MaxConcurrentChecks
	if limit < 1 {
		limit = 1
	}

	monitors, err := s.monitors.GetDueMonitors(ctx, limit)
	if err != nil {
		log.Printf("scheduler due monitor error: %v", err)
		return
	}
	if len(monitors) == 0 {
		return
	}

	var wg sync.WaitGroup
	sem := make(chan struct{}, limit)

	for _, monitor := range monitors {
		select {
		case <-ctx.Done():
			return
		default:
		}

		wg.Add(1)
		sem <- struct{}{}
		go func(monitor model.Monitor) {
			defer wg.Done()
			defer func() { <-sem }()
			s.checkOne(ctx, monitor)
		}(monitor)
	}

	wg.Wait()
}

func (s *MonitorScheduler) checkOne(parent context.Context, monitor model.Monitor) {
	// Call health evaluation pipeline!
	result, err := s.health.Evaluate(parent, monitor)
	if err != nil {
		log.Printf("monitor %s evaluate health check error: %v", monitor.ID, err)
		return
	}

	checkedAt := time.Now().UTC()

	updatedMonitor, err := s.monitors.RecordCheck(parent, monitor.ID, result, checkedAt, monitor.CheckInterval)
	if err != nil {
		log.Printf("monitor %s record check error: %v", monitor.ID, err)
	} else {
		// Evaluate transitions and queue notifications if necessary
		if err := s.notifications.EvaluateCheck(parent, updatedMonitor, result, checkedAt); err != nil {
			log.Printf("monitor %s evaluate check error: %v", monitor.ID, err)
		}
	}
}

