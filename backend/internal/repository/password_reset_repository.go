package repository

import (
	"context"
	"fmt"
	"time"

	"websage/backend/internal/model"

	"github.com/jackc/pgx/v5/pgxpool"
)

// PasswordResetRepository manages password_reset_tokens and the audit log.
type PasswordResetRepository interface {
	// CreateToken inserts a new reset token row (token_hash = SHA256(rawToken)).
	CreateToken(ctx context.Context, userID, tokenHash string, expiresAt time.Time, ip, userAgent string) error

	// GetByTokenHash fetches a token row by its SHA256 hash.
	GetByTokenHash(ctx context.Context, hash string) (model.PasswordResetToken, error)

	// MarkUsed sets used_at = NOW() on the given token row (one-time use).
	MarkUsed(ctx context.Context, id string) error

	// DeleteUserTokens removes all unused tokens for a user (after successful reset).
	DeleteUserTokens(ctx context.Context, userID string) error

	// LogAuditEvent writes a row to password_reset_audit_log.
	LogAuditEvent(ctx context.Context, userID *string, event, ip, userAgent, meta string) error
}

type postgresPasswordResetRepository struct {
	db *pgxpool.Pool
}

func NewPasswordResetRepository(db *pgxpool.Pool) PasswordResetRepository {
	return &postgresPasswordResetRepository{db: db}
}

func (r *postgresPasswordResetRepository) CreateToken(
	ctx context.Context,
	userID, tokenHash string,
	expiresAt time.Time,
	ip, userAgent string,
) error {
	_, err := r.db.Exec(ctx, `
		INSERT INTO password_reset_tokens(user_id, token_hash, expires_at, ip_address, user_agent)
		VALUES ($1, $2, $3, $4, $5)
	`, userID, tokenHash, expiresAt, ip, userAgent)
	if err != nil {
		return fmt.Errorf("create reset token: %w", err)
	}
	return nil
}

func (r *postgresPasswordResetRepository) GetByTokenHash(ctx context.Context, hash string) (model.PasswordResetToken, error) {
	var t model.PasswordResetToken
	err := r.db.QueryRow(ctx, `
		SELECT id, user_id, token_hash, expires_at, used_at, created_at, ip_address, user_agent
		FROM password_reset_tokens
		WHERE token_hash = $1
	`, hash).Scan(
		&t.ID, &t.UserID, &t.TokenHash,
		&t.ExpiresAt, &t.UsedAt, &t.CreatedAt,
		&t.IPAddress, &t.UserAgent,
	)
	if err != nil {
		return model.PasswordResetToken{}, mapDBError(err)
	}
	return t, nil
}

func (r *postgresPasswordResetRepository) MarkUsed(ctx context.Context, id string) error {
	_, err := r.db.Exec(ctx, `
		UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1
	`, id)
	return err
}

func (r *postgresPasswordResetRepository) DeleteUserTokens(ctx context.Context, userID string) error {
	_, err := r.db.Exec(ctx, `
		DELETE FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL
	`, userID)
	return err
}

func (r *postgresPasswordResetRepository) LogAuditEvent(
	ctx context.Context,
	userID *string,
	event, ip, userAgent, meta string,
) error {
	_, err := r.db.Exec(ctx, `
		INSERT INTO password_reset_audit_log(user_id, event, ip_address, user_agent, meta)
		VALUES ($1, $2, $3, $4, $5)
	`, userID, event, ip, userAgent, meta)
	if err != nil {
		// Audit logging failure must not break the main flow
		return fmt.Errorf("log audit event: %w", err)
	}
	return nil
}
