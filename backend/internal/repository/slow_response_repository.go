package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type SlowResponseRepository interface {
	CreateEvent(ctx context.Context, monitorID string, responseTimeMS int, thresholdMS int, checkedAt time.Time, notificationSent bool) error
}

type postgresSlowResponseRepository struct {
	db *pgxpool.Pool
}

func NewSlowResponseRepository(db *pgxpool.Pool) SlowResponseRepository {
	return &postgresSlowResponseRepository{db: db}
}

func (r *postgresSlowResponseRepository) CreateEvent(
	ctx context.Context,
	monitorID string,
	responseTimeMS int,
	thresholdMS int,
	checkedAt time.Time,
	notificationSent bool,
) error {
	_, err := r.db.Exec(ctx, `
		INSERT INTO slow_response_events(monitor_id, response_time_ms, threshold_ms, checked_at, notification_sent)
		VALUES($1, $2, $3, $4, $5)
	`, monitorID, responseTimeMS, thresholdMS, checkedAt, notificationSent)

	if err != nil {
		return fmt.Errorf("create slow response event: %w", err)
	}
	return nil
}
