package repository

import (
	"context"
	"fmt"

	"websage/backend/internal/model"

	"github.com/jackc/pgx/v5/pgxpool"
)

type RecipientRepository interface {
	List(ctx context.Context) ([]model.Recipient, error)
	Create(ctx context.Context, email string) (model.Recipient, error)
	Delete(ctx context.Context, id string) error
}

type postgresRecipientRepository struct {
	db *pgxpool.Pool
}

func NewRecipientRepository(db *pgxpool.Pool) RecipientRepository {
	return &postgresRecipientRepository{db: db}
}

func (r *postgresRecipientRepository) List(ctx context.Context) ([]model.Recipient, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id, email, created_at
		FROM notification_recipients
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("list recipients: %w", err)
	}
	defer rows.Close()

	recipients := []model.Recipient{}
	for rows.Next() {
		var item model.Recipient
		if err := rows.Scan(&item.ID, &item.Email, &item.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan recipient: %w", err)
		}
		recipients = append(recipients, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate recipients: %w", err)
	}
	return recipients, nil
}

func (r *postgresRecipientRepository) Create(ctx context.Context, email string) (model.Recipient, error) {
	var item model.Recipient
	err := r.db.QueryRow(ctx, `
		INSERT INTO notification_recipients(email)
		VALUES($1)
		RETURNING id, email, created_at
	`, email).Scan(&item.ID, &item.Email, &item.CreatedAt)
	if err != nil {
		return model.Recipient{}, fmt.Errorf("create recipient: %w", err)
	}
	return item, nil
}

func (r *postgresRecipientRepository) Delete(ctx context.Context, id string) error {
	tag, err := r.db.Exec(ctx, "DELETE FROM notification_recipients WHERE id = $1", id)
	if err != nil {
		return fmt.Errorf("delete recipient: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return model.ErrNotFound
	}
	return nil
}
