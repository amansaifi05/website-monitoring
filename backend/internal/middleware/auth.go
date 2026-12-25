package middleware

import (
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strings"

	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

func Auth(db *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header is required"})
			c.Abort()
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if !(len(parts) == 2 && parts[0] == "Bearer") {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header must be Bearer token"})
			c.Abort()
			return
		}

		tokenString := parts[1]
		claims, err := utils.ValidateToken(tokenString)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			c.Abort()
			return
		}

		tokenHash := sha256.Sum256([]byte(tokenString))
		var revoked bool
		if err := db.QueryRow(c.Request.Context(), `
			SELECT EXISTS(
				SELECT 1 FROM revoked_tokens
				WHERE token_hash = $1 AND expires_at > NOW()
			)
		`, hex.EncodeToString(tokenHash[:])).Scan(&revoked); err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Could not validate session"})
			c.Abort()
			return
		}
		if revoked {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Session has been logged out"})
			c.Abort()
			return
		}

		c.Set("userID", claims.UserID)
		c.Set("userEmail", claims.Email)
		c.Set("userRole", claims.Role)
		c.Set("rawToken", tokenString)
		c.Set("tokenExpiresAt", claims.ExpiresAt.Time)
		c.Next()
	}
}
