package service

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"log"
	"strings"
	"time"

	"websage/backend/internal/model"
	"websage/backend/internal/repository"
	"websage/backend/internal/utils"

	"golang.org/x/crypto/bcrypt"
)

var (
	ErrInvalidCredentials = errors.New("invalid email or password")
	ErrUserDisabled       = errors.New("user account is disabled")
	ErrInviteExpired      = errors.New("invite link has expired")
	ErrInvalidToken       = errors.New("invalid invite token")

	// Password reset specific errors
	ErrResetTokenInvalid = errors.New("reset link has expired or is invalid")
	ErrResetTokenExpired = errors.New("reset link has expired")
	ErrResetTokenUsed    = errors.New("reset link has already been used")
	ErrWeakPassword      = errors.New("password must be at least 6 characters")
)

// bcrypt cost 12 for password reset (OWASP recommended minimum for new hashes).
const bcryptResetCost = 12

// Rate limiting: 5 req/hr per email, 10 req/hr per IP.
const (
	emailRateLimit  = 5
	ipRateLimit     = 10
	rateLimitWindow = time.Hour
)

// resetTokenTTL is 15 minutes per spec.
const resetTokenTTL = 15 * time.Minute

type UserService interface {
	Authenticate(ctx context.Context, email, password string) (string, model.User, error)
	InviteUser(ctx context.Context, email, role string) (model.User, string, error)
	SetPassword(ctx context.Context, token, password string) error
	ListUsers(ctx context.Context) ([]model.User, error)
	DeleteUser(ctx context.Context, id string) error
	GetByID(ctx context.Context, id string) (model.User, error)

	// OWASP password reset flow
	ForgotPassword(ctx context.Context, email, ip, userAgent string) error
	ResetPassword(ctx context.Context, rawToken, newPassword, ip, userAgent string) error
}

type userService struct {
	repo            repository.UserRepository
	resetRepo       repository.PasswordResetRepository
	settingsService SettingsService
	rateLimiter     *rateLimiter
	frontendURL     string
}

func NewUserService(repo repository.UserRepository, resetRepo repository.PasswordResetRepository, settingsService SettingsService, frontendURL string) UserService {
	return &userService{
		repo:            repo,
		resetRepo:       resetRepo,
		settingsService: settingsService,
		rateLimiter:     newRateLimiter(),
		frontendURL:     frontendURL,
	}
}

// -------------------------------------------------------------------------
// Authenticate
// -------------------------------------------------------------------------

func (s *userService) Authenticate(ctx context.Context, email, password string) (string, model.User, error) {
	u, err := s.repo.GetByEmail(ctx, email)
	if err != nil {
		return "", model.User{}, ErrInvalidCredentials
	}

	if u.Status == "DISABLED" {
		return "", model.User{}, ErrUserDisabled
	}

	if u.Status == "INVITED" || u.PasswordHash == nil {
		return "", model.User{}, errors.New("please complete your password setup before logging in")
	}

	if err := utils.ComparePasswords(*u.PasswordHash, password); err != nil {
		return "", model.User{}, ErrInvalidCredentials
	}

	token, err := utils.GenerateToken(u.ID, u.Email, u.Role)
	if err != nil {
		return "", model.User{}, fmt.Errorf("generate token: %w", err)
	}

	return token, u, nil
}

// -------------------------------------------------------------------------
// InviteUser
// -------------------------------------------------------------------------

func (s *userService) InviteUser(ctx context.Context, email, role string) (model.User, string, error) {
	trimmedEmail := strings.TrimSpace(email)
	if trimmedEmail == "" {
		return model.User{}, "", utils.ValidationError("email", "Email address is required")
	}

	// Validate role
	role = strings.ToUpper(strings.TrimSpace(role))
	if role != "SUPER_ADMIN" && role != "ADMIN" && role != "MANAGER" && role != "EMPLOYEE" {
		return model.User{}, "", utils.ValidationError("role", "Invalid role selected")
	}

	// Generate invite token
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return model.User{}, "", fmt.Errorf("generate random token: %w", err)
	}
	token := hex.EncodeToString(b)
	expiresAt := time.Now().Add(24 * time.Hour)

	// Save to DB
	u, err := s.repo.CreateInvite(ctx, trimmedEmail, role, token, expiresAt)
	if err != nil {
		return model.User{}, "", err
	}

	// Construct invite link dynamically
	frontendBase := s.frontendURL
	if originVal := ctx.Value("origin"); originVal != nil {
		if originStr, ok := originVal.(string); ok && originStr != "" {
			frontendBase = originStr
		}
	}
	inviteLink := fmt.Sprintf("%s/set-password?token=%s", strings.TrimSuffix(frontendBase, "/"), token)

	// Log link to terminal (essential for local dev & testing without SMTP)
	log.Printf("====================================================")
	log.Printf("📧 USER INVITED: %s (Role: %s)", trimmedEmail, role)
	log.Printf("🔗 INVITE LINK: %s", inviteLink)
	log.Printf("====================================================")

	// Send email notification if SMTP is configured
	globalSettings, err := s.settingsService.GetNotificationSettings(ctx)
	if err == nil && globalSettings.EmailNotificationsEnabled && globalSettings.SMTPHost != "" {
		subject := "✉️ WebSage: Invitation to Join Dashboard"
		body := fmt.Sprintf(`
			<div style="font-family: sans-serif; padding: 20px; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 8px;">
				<h2 style="color: #6366f1; margin-top: 0;">Welcome to WebSage</h2>
				<p>You have been invited to join the WebSage monitoring portal as an <strong>%s</strong>.</p>
				<p>Please click the button below to set up your password and activate your account:</p>
				<p style="margin: 24px 0;">
					<a href="%s" style="background-color: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Set Password &amp; Join</a>
				</p>
				<p style="font-size: 12px; color: #64748b;">Or copy and paste this link into your browser: <br />%s</p>
				<hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
				<p style="font-size: 12px; color: #64748b; margin-bottom: 0;">This invite link will expire in 24 hours.</p>
			</div>
		`, role, inviteLink, inviteLink)

		_ = SendSMTP(globalSettings, trimmedEmail, subject, body)
	}

	return u, inviteLink, nil
}

// -------------------------------------------------------------------------
// SetPassword (invite flow — uses existing DefaultCost hash)
// -------------------------------------------------------------------------

func (s *userService) SetPassword(ctx context.Context, token, password string) error {
	u, err := s.repo.GetByInviteToken(ctx, token)
	if err != nil {
		return ErrInvalidToken
	}

	if u.InviteTokenExpiresAt != nil && time.Now().After(*u.InviteTokenExpiresAt) {
		return ErrInviteExpired
	}

	if err := validatePasswordPolicy(password); err != nil {
		return err
	}

	passwordHash, err := utils.HashPassword(password)
	if err != nil {
		return fmt.Errorf("hash password: %w", err)
	}

	return s.repo.ActivateUser(ctx, u.ID, passwordHash)
}

// -------------------------------------------------------------------------
// ForgotPassword — OWASP compliant
// Always returns nil to prevent account enumeration.
// -------------------------------------------------------------------------

func (s *userService) ForgotPassword(ctx context.Context, email, ip, userAgent string) error {
	email = strings.ToLower(strings.TrimSpace(email))

	// --- Rate limiting (per email + per IP) ---
	emailKey := "email:" + email
	ipKey := "ip:" + ip
	emailAllowed := s.rateLimiter.Check(emailKey, emailRateLimit, rateLimitWindow)
	ipAllowed := s.rateLimiter.Check(ipKey, ipRateLimit, rateLimitWindow)

	// Audit regardless of rate limit
	_ = s.resetRepo.LogAuditEvent(ctx, nil, model.AuditForgotPasswordRequested, ip, userAgent, "email="+email)

	if !emailAllowed || !ipAllowed {
		// OWASP: silently return — do not reveal rate limit to caller
		return nil
	}

	// Look up user — but never reveal whether the account exists
	u, err := s.repo.GetByEmail(ctx, email)
	if err != nil {
		// No account: return nil (OWASP: same response as success)
		return nil
	}

	if u.Status == "DISABLED" {
		// Disabled: same silent treatment
		return nil
	}

	// Generate 32-byte cryptographically secure random token
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		log.Printf("⚠️  forgot-password: failed to generate token: %v", err)
		return nil
	}
	rawToken := hex.EncodeToString(raw) // 64-char hex string

	// Store SHA256(rawToken) — never the raw token
	hash := sha256.Sum256([]byte(rawToken))
	tokenHash := hex.EncodeToString(hash[:])
	expiresAt := time.Now().Add(resetTokenTTL)

	if err := s.resetRepo.CreateToken(ctx, u.ID, tokenHash, expiresAt, ip, userAgent); err != nil {
		log.Printf("⚠️  forgot-password: failed to store token: %v", err)
		return nil
	}

	// Build reset link dynamically (rawToken in URL, not the hash)
	frontendBase := s.frontendURL
	if originVal := ctx.Value("origin"); originVal != nil {
		if originStr, ok := originVal.(string); ok && originStr != "" {
			frontendBase = originStr
		}
	}
	resetLink := fmt.Sprintf("%s/reset-password?token=%s", strings.TrimSuffix(frontendBase, "/"), rawToken)

	// Always log to terminal for dev convenience
	log.Printf("====================================================")
	log.Printf("🔐 PASSWORD RESET REQUESTED: %s", email)
	log.Printf("🔗 RESET LINK (expires in 15 min): %s", resetLink)
	log.Printf("====================================================")

	// Send email if SMTP is configured
	globalSettings, err2 := s.settingsService.GetNotificationSettings(ctx)
	if err2 == nil && globalSettings.EmailNotificationsEnabled && globalSettings.SMTPHost != "" {
		subject := "Reset your WebSage password"
		body := buildResetEmailBody(u.Email, resetLink, ip, userAgent)
		if smtpErr := SendSMTP(globalSettings, u.Email, subject, body); smtpErr != nil {
			log.Printf("⚠️  forgot-password: SMTP error: %v", smtpErr)
		} else {
			uid := u.ID
			_ = s.resetRepo.LogAuditEvent(ctx, &uid, model.AuditResetEmailSent, ip, userAgent, "")
		}
	} else {
		// No SMTP: audit as "sent" since link is in console
		uid := u.ID
		_ = s.resetRepo.LogAuditEvent(ctx, &uid, model.AuditResetEmailSent, ip, userAgent, "console_fallback")
	}

	return nil
}

// -------------------------------------------------------------------------
// ResetPassword — OWASP compliant
// -------------------------------------------------------------------------

func (s *userService) ResetPassword(ctx context.Context, rawToken, newPassword, ip, userAgent string) error {
	// Validate password policy before any DB lookup
	if err := validatePasswordPolicy(newPassword); err != nil {
		return err
	}

	// Compute SHA256(rawToken) for DB lookup
	hash := sha256.Sum256([]byte(rawToken))
	tokenHash := hex.EncodeToString(hash[:])

	// Fetch token record
	record, err := s.resetRepo.GetByTokenHash(ctx, tokenHash)
	if err != nil {
		_ = s.resetRepo.LogAuditEvent(ctx, nil, model.AuditInvalidToken, ip, userAgent, "token_not_found")
		return ErrResetTokenInvalid
	}

	// Check one-time use
	if record.UsedAt != nil {
		uid := record.UserID
		_ = s.resetRepo.LogAuditEvent(ctx, &uid, model.AuditInvalidToken, ip, userAgent, "token_already_used")
		return ErrResetTokenUsed
	}

	// Check expiry
	if time.Now().After(record.ExpiresAt) {
		uid := record.UserID
		_ = s.resetRepo.LogAuditEvent(ctx, &uid, model.AuditExpiredToken, ip, userAgent, "")
		return ErrResetTokenExpired
	}

	// Fetch user and check active status
	u, err := s.repo.GetByID(ctx, record.UserID)
	if err != nil || u.Status == "DISABLED" {
		uid := record.UserID
		_ = s.resetRepo.LogAuditEvent(ctx, &uid, model.AuditPasswordResetFailed, ip, userAgent, "user_inactive")
		return ErrResetTokenInvalid
	}

	// Hash new password with bcrypt cost 12 (OWASP)
	newHash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcryptResetCost)
	if err != nil {
		uid := u.ID
		_ = s.resetRepo.LogAuditEvent(ctx, &uid, model.AuditPasswordResetFailed, ip, userAgent, "bcrypt_error")
		return fmt.Errorf("hash new password: %w", err)
	}

	// Update user password
	if err := s.repo.ActivateUser(ctx, u.ID, string(newHash)); err != nil {
		uid := u.ID
		_ = s.resetRepo.LogAuditEvent(ctx, &uid, model.AuditPasswordResetFailed, ip, userAgent, "db_update_error")
		return fmt.Errorf("update password: %w", err)
	}

	// Mark token as used (one-time enforcement)
	_ = s.resetRepo.MarkUsed(ctx, record.ID)

	// Invalidate all remaining unused tokens for this user
	_ = s.resetRepo.DeleteUserTokens(ctx, u.ID)

	// Audit: success
	uid := u.ID
	_ = s.resetRepo.LogAuditEvent(ctx, &uid, model.AuditPasswordResetSuccess, ip, userAgent, "")

	// Send confirmation email
	globalSettings, err2 := s.settingsService.GetNotificationSettings(ctx)
	if err2 == nil && globalSettings.EmailNotificationsEnabled && globalSettings.SMTPHost != "" {
		subject := "Password Changed Successfully — WebSage"
		body := buildPasswordChangedEmailBody(u.Email, ip, userAgent)
		_ = SendSMTP(globalSettings, u.Email, subject, body)
	}

	log.Printf("✅ Password reset successful for user: %s (IP: %s)", u.Email, ip)
	return nil
}

// -------------------------------------------------------------------------
// List / Delete / GetByID
// -------------------------------------------------------------------------

func (s *userService) ListUsers(ctx context.Context) ([]model.User, error) {
	return s.repo.List(ctx)
}

func (s *userService) DeleteUser(ctx context.Context, id string) error {
	return s.repo.Delete(ctx, id)
}

func (s *userService) GetByID(ctx context.Context, id string) (model.User, error) {
	return s.repo.GetByID(ctx, id)
}

// -------------------------------------------------------------------------
// Email templates
// -------------------------------------------------------------------------

func buildResetEmailBody(email, resetLink, ip, userAgent string) string {
	return fmt.Sprintf(`
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0a0a0f;padding:40px 20px;">
  <div style="max-width:520px;margin:0 auto;background:#111118;border:1px solid rgba(255,255,255,0.08);border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#0d9488,#0891b2);padding:32px;text-align:center;">
      <h1 style="color:white;margin:0;font-size:22px;font-weight:700;">🔐 Reset Your Password</h1>
    </div>
    <div style="padding:32px;">
      <p style="color:#a1a1aa;font-size:15px;line-height:1.6;margin:0 0 24px;">
        Hi <strong style="color:#f4f4f5;">%s</strong>,<br/><br/>
        We received a request to reset your WebSage password. This link expires in <strong style="color:#22d3ee;">15 minutes</strong>.
      </p>
      <div style="text-align:center;margin:32px 0;">
        <a href="%s" style="display:inline-block;background:linear-gradient(135deg,#0d9488,#0891b2);color:white;text-decoration:none;padding:14px 36px;border-radius:10px;font-weight:700;font-size:15px;">
          Reset Password →
        </a>
      </div>
      <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:16px;margin-top:24px;">
        <p style="color:#71717a;font-size:12px;margin:0 0 8px;"><strong style="color:#a1a1aa;">Request details:</strong></p>
        <p style="color:#71717a;font-size:12px;margin:4px 0;">🌐 IP Address: %s</p>
        <p style="color:#71717a;font-size:12px;margin:4px 0;">🖥️ Browser: %s</p>
      </div>
      <p style="color:#52525b;font-size:12px;margin-top:24px;">
        If you didn't request this, you can safely ignore this email.
      </p>
    </div>
    <div style="border-top:1px solid rgba(255,255,255,0.06);padding:20px 32px;text-align:center;">
      <p style="color:#3f3f46;font-size:11px;margin:0;">© WebSage — Growth Natives Internal Systems</p>
    </div>
  </div>
</div>`, email, resetLink, ip, userAgent)
}

func buildPasswordChangedEmailBody(email, ip, userAgent string) string {
	return fmt.Sprintf(`
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0a0a0f;padding:40px 20px;">
  <div style="max-width:520px;margin:0 auto;background:#111118;border:1px solid rgba(255,255,255,0.08);border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#059669,#0d9488);padding:32px;text-align:center;">
      <h1 style="color:white;margin:0;font-size:22px;font-weight:700;">✅ Password Changed</h1>
    </div>
    <div style="padding:32px;">
      <p style="color:#a1a1aa;font-size:15px;line-height:1.6;margin:0 0 24px;">
        Hi <strong style="color:#f4f4f5;">%s</strong>,<br/><br/>
        Your WebSage password has been changed successfully.
      </p>
      <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:16px;margin-top:16px;">
        <p style="color:#71717a;font-size:12px;margin:0 0 8px;"><strong style="color:#a1a1aa;">Change details:</strong></p>
        <p style="color:#71717a;font-size:12px;margin:4px 0;">🕐 Time: %s</p>
        <p style="color:#71717a;font-size:12px;margin:4px 0;">🌐 IP: %s</p>
        <p style="color:#71717a;font-size:12px;margin:4px 0;">🖥️ Browser: %s</p>
      </div>
      <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:16px;margin-top:20px;">
        <p style="color:#fca5a5;font-size:13px;margin:0;">
          ⚠️ <strong>If this wasn't you</strong>, contact your administrator immediately.
        </p>
      </div>
    </div>
    <div style="border-top:1px solid rgba(255,255,255,0.06);padding:20px 32px;text-align:center;">
      <p style="color:#3f3f46;font-size:11px;margin:0;">© WebSage — Growth Natives Internal Systems</p>
    </div>
  </div>
</div>`, email, time.Now().UTC().Format(time.RFC1123), ip, userAgent)
}

type PasswordValidationError struct {
	Msg string
}

func (e *PasswordValidationError) Error() string {
	return e.Msg
}

func (e *PasswordValidationError) Is(target error) bool {
	return target.Error() == ErrWeakPassword.Error()
}

func validatePasswordPolicy(password string) error {
	if len(password) < 8 || len(password) > 25 {
		return &PasswordValidationError{Msg: "password must be between 8 and 25 characters"}
	}
	firstChar := password[0]
	if firstChar < 'A' || firstChar > 'Z' {
		return &PasswordValidationError{Msg: "password must start with an uppercase letter"}
	}
	specialChars := "!@#$%^&*(),.?\":{}|<>"
	hasSpecial := false
	for _, r := range password {
		if strings.ContainsRune(specialChars, r) {
			hasSpecial = true
			break
		}
	}
	if !hasSpecial {
		return &PasswordValidationError{Msg: "password must contain at least one special character (e.g. @, #)"}
	}
	return nil
}
