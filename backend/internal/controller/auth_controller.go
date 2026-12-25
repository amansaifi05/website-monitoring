package controller

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"net/http"
	"time"

	"websage/backend/internal/model"
	"websage/backend/internal/service"
	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

type AuthController struct {
	userService service.UserService
	db          *pgxpool.Pool
}

func NewAuthController(userService service.UserService, db *pgxpool.Pool) *AuthController {
	return &AuthController{userService: userService, db: db}
}

// Login handles POST /api/v1/auth/login
func (ac *AuthController) Login(c *gin.Context) {
	var req model.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Username and password are required")
		return
	}

	token, u, err := ac.userService.Authenticate(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		if errors.Is(err, service.ErrInvalidCredentials) || errors.Is(err, service.ErrUserDisabled) {
			utils.JSONError(c, http.StatusUnauthorized, err.Error())
		} else {
			utils.JSONError(c, http.StatusBadRequest, err.Error())
		}
		return
	}

	c.JSON(http.StatusOK, model.LoginResponse{
		Token: token,
		User:  u,
	})
}

// Me handles GET /api/v1/auth/me
func (ac *AuthController) Me(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
	if !exists {
		utils.JSONError(c, http.StatusUnauthorized, "Unauthorized")
		return
	}

	userID, ok := userIDVal.(string)
	if !ok {
		utils.JSONError(c, http.StatusUnauthorized, "Unauthorized")
		return
	}

	u, err := ac.userService.GetByID(c.Request.Context(), userID)
	if err != nil {
		utils.JSONError(c, http.StatusNotFound, "User not found")
		return
	}

	c.JSON(http.StatusOK, u)
}

// Logout handles POST /api/v1/auth/logout
func (ac *AuthController) Logout(c *gin.Context) {
	rawToken, tokenOK := c.Get("rawToken")
	expiresAt, expiryOK := c.Get("tokenExpiresAt")
	token, tokenTypeOK := rawToken.(string)
	expiry, expiryTypeOK := expiresAt.(time.Time)
	if !tokenOK || !expiryOK || !tokenTypeOK || !expiryTypeOK {
		utils.JSONError(c, http.StatusUnauthorized, "Invalid session")
		return
	}

	tokenHash := sha256.Sum256([]byte(token))
	if _, err := ac.db.Exec(c.Request.Context(), "DELETE FROM revoked_tokens WHERE expires_at <= NOW()"); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Could not end session")
		return
	}
	if _, err := ac.db.Exec(c.Request.Context(), `
		INSERT INTO revoked_tokens(token_hash, expires_at)
		VALUES($1, $2)
		ON CONFLICT (token_hash) DO NOTHING
	`, hex.EncodeToString(tokenHash[:]), expiry); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Could not end session")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Logged out successfully"})
}

// SetPassword handles POST /api/v1/auth/set-password (invite flow)
func (ac *AuthController) SetPassword(c *gin.Context) {
	var req model.SetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	err := ac.userService.SetPassword(c.Request.Context(), req.Token, req.Password)
	if err != nil {
		if errors.Is(err, service.ErrInvalidToken) || errors.Is(err, service.ErrInviteExpired) || errors.Is(err, service.ErrWeakPassword) {
			utils.JSONError(c, http.StatusBadRequest, err.Error())
		} else {
			utils.JSONError(c, http.StatusInternalServerError, "Could not activate account. Try again.")
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Password updated successfully. You can now log in."})
}

// ForgotPassword handles POST /api/v1/auth/forgot-password
// OWASP: Always returns the same 200 response regardless of outcome.
func (ac *AuthController) ForgotPassword(c *gin.Context) {
	var req model.ForgotPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		// Even on bad input, return the neutral message (OWASP)
		c.JSON(http.StatusOK, gin.H{
			"message": "If the email exists, a password reset link has been sent.",
		})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	origin := utils.GetSecureRequestOrigin(c.Request)
	ctx := context.WithValue(c.Request.Context(), "origin", origin)

	// Fire-and-forget: errors are swallowed inside service (OWASP)
	_ = ac.userService.ForgotPassword(ctx, req.Email, ip, userAgent)

	// OWASP: Always identical response — never reveal account existence
	c.JSON(http.StatusOK, gin.H{
		"message": "If the email exists, a password reset link has been sent.",
	})
}

// ResetPassword handles POST /api/v1/auth/reset-password
func (ac *AuthController) ResetPassword(c *gin.Context) {
	var req model.ResetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Token and password are required")
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	err := ac.userService.ResetPassword(c.Request.Context(), req.Token, req.Password, ip, userAgent)
	if err != nil {
		switch {
		case errors.Is(err, service.ErrWeakPassword):
			utils.JSONError(c, http.StatusBadRequest, err.Error())
		case errors.Is(err, service.ErrResetTokenExpired):
			utils.JSONError(c, http.StatusBadRequest, "Reset link has expired. Please request a new one.")
		case errors.Is(err, service.ErrResetTokenUsed):
			utils.JSONError(c, http.StatusBadRequest, "This reset link has already been used.")
		case errors.Is(err, service.ErrResetTokenInvalid):
			utils.JSONError(c, http.StatusBadRequest, "Reset link has expired or is invalid.")
		default:
			utils.JSONError(c, http.StatusInternalServerError, "Could not reset password. Please try again.")
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Password updated successfully. You can now log in."})
}
