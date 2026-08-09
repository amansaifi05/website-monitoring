package repository

import (
	"context"
	"errors"
	"fmt"

	"websage/backend/internal/model"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type IncidentRepository interface {
	GetActiveByMonitorID(ctx context.Context, monitorID string) (*model.Incident, error)
	Create(ctx context.Context, monitorID string, errorMessage string) (model.Incident, error)
	Resolve(ctx context.Context, id string) error
	MarkAlertSent(ctx context.Context, id string) error
}

type postgresIncidentRepository struct {
	db *pgxpool.Pool
}

func NewIncidentRepository(db *pgxpool.Pool) IncidentRepository {
	return &postgresIncidentRepository{db: db}
}

func (r *postgresIncidentRepository) GetActiveByMonitorID(ctx context.Context, monitorID string) (*model.Incident, error) {
	var item model.Incident
	err := r.db.QueryRow(ctx, `
		SELECT id, monitor_id, status, started_at, resolved_at, COALESCE(error_message, ''), alert_sent
		FROM incidents
		WHERE monitor_id = $1 AND status = 'OPEN'
		LIMIT 1
	`, monitorID).Scan(&item.ID, &item.MonitorID, &item.Status, &item.StartedAt, &item.ResolvedAt, &item.ErrorMessage, &item.AlertSent)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, fmt.Errorf("get active incident: %w", err)
	}
	return &item, nil
}

func (r *postgresIncidentRepository) Create(ctx context.Context, monitorID string, errorMessage string) (model.Incident, error) {
	var item model.Incident
	err := r.db.QueryRow(ctx, `
		INSERT INTO incidents (monitor_id, status, error_message, alert_sent)
		VALUES ($1, 'OPEN', $2, FALSE)
		RETURNING id, monitor_id, status, started_at, resolved_at, COALESCE(error_message, ''), alert_sent
	`, monitorID, errorMessage).Scan(&item.ID, &item.MonitorID, &item.Status, &item.StartedAt, &item.ResolvedAt, &item.ErrorMessage, &item.AlertSent)

	if err != nil {
		return model.Incident{}, fmt.Errorf("create incident: %w", err)
	}
	return item, nil
}

func (r *postgresIncidentRepository) Resolve(ctx context.Context, id string) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE incidents
		SET status = 'RESOLVED',
			resolved_at = NOW()
		WHERE id = $1 AND status = 'OPEN'
	`, id)
	if err != nil {
		return fmt.Errorf("resolve incident: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return model.ErrNotFound
	}
	return nil
}

func (r *postgresIncidentRepository) MarkAlertSent(ctx context.Context, id string) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE incidents
		SET alert_sent = TRUE
		WHERE id = $1
	`, id)
	if err != nil {
		return fmt.Errorf("mark alert sent: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return model.ErrNotFound
	}
	return nil
}
