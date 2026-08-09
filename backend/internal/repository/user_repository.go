package repository

import (
	"context"
	"fmt"
	"time"

	"websage/backend/internal/model"

	"github.com/jackc/pgx/v5/pgxpool"
)

type UserRepository interface {
	CreateInvite(ctx context.Context, email string, role string, token string, expiresAt time.Time) (model.User, error)
	GetByID(ctx context.Context, id string) (model.User, error)
	GetByEmail(ctx context.Context, email string) (model.User, error)
	GetByInviteToken(ctx context.Context, token string) (model.User, error)
	ActivateUser(ctx context.Context, id string, passwordHash string) error
	List(ctx context.Context) ([]model.User, error)
	Delete(ctx context.Context, id string) error
}

type postgresUserRepository struct {
	db *pgxpool.Pool
}

func NewUserRepository(db *pgxpool.Pool) UserRepository {
	return &postgresUserRepository{db: db}
}

func (r *postgresUserRepository) CreateInvite(ctx context.Context, email string, role string, token string, expiresAt time.Time) (model.User, error) {
	query := `
		INSERT INTO users(email, role, status, invite_token, invite_token_expires_at)
		VALUES($1, $2, 'INVITED', $3, $4)
		RETURNING id, email, role, status, created_at, updated_at
	`
	var u model.User
	err := r.db.QueryRow(ctx, query, email, role, token, expiresAt).Scan(
		&u.ID, &u.Email, &u.Role, &u.Status, &u.CreatedAt, &u.UpdatedAt,
	)
	if err != nil {
		return model.User{}, mapDBError(err)
	}
	return u, nil
}

func (r *postgresUserRepository) GetByID(ctx context.Context, id string) (model.User, error) {
	query := `
		SELECT id, email, password_hash, role, status, invite_token, invite_token_expires_at, created_at, updated_at
		FROM users
		WHERE id = $1
	`
	var u model.User
	err := r.db.QueryRow(ctx, query, id).Scan(
		&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.Status, &u.InviteToken, &u.InviteTokenExpiresAt, &u.CreatedAt, &u.UpdatedAt,
	)
	if err != nil {
		return model.User{}, mapDBError(err)
	}
	return u, nil
}

func (r *postgresUserRepository) GetByEmail(ctx context.Context, email string) (model.User, error) {
	query := `
		SELECT id, email, password_hash, role, status, invite_token, invite_token_expires_at, created_at, updated_at
		FROM users
		WHERE LOWER(email) = LOWER($1)
	`
	var u model.User
	err := r.db.QueryRow(ctx, query, email).Scan(
		&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.Status, &u.InviteToken, &u.InviteTokenExpiresAt, &u.CreatedAt, &u.UpdatedAt,
	)
	if err != nil {
		return model.User{}, mapDBError(err)
	}
	return u, nil
}

func (r *postgresUserRepository) GetByInviteToken(ctx context.Context, token string) (model.User, error) {
	query := `
		SELECT id, email, password_hash, role, status, invite_token, invite_token_expires_at, created_at, updated_at
		FROM users
		WHERE invite_token = $1
	`
	var u model.User
	err := r.db.QueryRow(ctx, query, token).Scan(
		&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.Status, &u.InviteToken, &u.InviteTokenExpiresAt, &u.CreatedAt, &u.UpdatedAt,
	)
	if err != nil {
		return model.User{}, mapDBError(err)
	}
	return u, nil
}

func (r *postgresUserRepository) ActivateUser(ctx context.Context, id string, passwordHash string) error {
	query := `
		UPDATE users
		SET password_hash = $1, status = 'ACTIVE', invite_token = NULL, invite_token_expires_at = NULL, updated_at = NOW()
		WHERE id = $2
	`
	_, err := r.db.Exec(ctx, query, passwordHash, id)
	return err
}

func (r *postgresUserRepository) List(ctx context.Context) ([]model.User, error) {
	query := `
		SELECT id, email, role, status, created_at, updated_at
		FROM users
		ORDER BY created_at DESC
	`
	rows, err := r.db.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("list users: %w", err)
	}
	defer rows.Close()

	var users []model.User
	for rows.Next() {
		var u model.User
		err := rows.Scan(&u.ID, &u.Email, &u.Role, &u.Status, &u.CreatedAt, &u.UpdatedAt)
		if err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		users = append(users, u)
	}
	return users, rows.Err()
}

func (r *postgresUserRepository) Delete(ctx context.Context, id string) error {
	_, err := r.db.Exec(ctx, "DELETE FROM users WHERE id = $1", id)
	return err
}
