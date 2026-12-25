package model

import "time"

// ---- User ---------------------------------------------------------------

type User struct {
	ID                   string     `json:"id"`
	Email                string     `json:"email"`
	PasswordHash         *string    `json:"-"`
	Role                 string     `json:"role"` // SUPER_ADMIN, ADMIN, MANAGER, EMPLOYEE
	Status               string     `json:"status"` // INVITED, ACTIVE, DISABLED
	InviteToken          *string    `json:"-"`
	InviteTokenExpiresAt *time.Time `json:"-"`
	CreatedAt            time.Time  `json:"created_at"`
	UpdatedAt            time.Time  `json:"updated_at"`
}

type LoginRequest struct {
	// Email is retained as the JSON field name for backwards compatibility.
	// It accepts either a username (for the default admin account) or an email.
	Email    string `json:"email" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type LoginResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type InviteUserRequest struct {
	Email string `json:"email" binding:"required,email"`
	Role  string `json:"role" binding:"required"`
}

type SetPasswordRequest struct {
	Token    string `json:"token" binding:"required"`
	Password string `json:"password" binding:"required,min=6"`
}

// ---- Password Reset -----------------------------------------------------

type ForgotPasswordRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type ResetPasswordRequest struct {
	Token    string `json:"token" binding:"required"`
	Password string `json:"password" binding:"required"`
}

// PasswordResetToken maps to the password_reset_tokens table.
// Only the SHA256 hash of the raw token is ever stored.
type PasswordResetToken struct {
	ID        string     `json:"id"`
	UserID    string     `json:"user_id"`
	TokenHash string     `json:"-"` // SHA256 hex — never sent to client
	ExpiresAt time.Time  `json:"expires_at"`
	UsedAt    *time.Time `json:"used_at,omitempty"`
	CreatedAt time.Time  `json:"created_at"`
	IPAddress string     `json:"ip_address,omitempty"`
	UserAgent string     `json:"user_agent,omitempty"`
}

// ---- Audit Events -------------------------------------------------------

const (
	AuditForgotPasswordRequested = "FORGOT_PASSWORD_REQUESTED"
	AuditResetEmailSent          = "RESET_EMAIL_SENT"
	AuditPasswordResetSuccess    = "PASSWORD_RESET_SUCCESS"
	AuditPasswordResetFailed     = "PASSWORD_RESET_FAILED"
	AuditExpiredToken            = "EXPIRED_TOKEN"
	AuditInvalidToken            = "INVALID_TOKEN"
)
