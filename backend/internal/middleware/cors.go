package middleware

import (
	"context"
	"net/http"
	"time"

	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

func CORS(db *pgxpool.Pool) gin.HandlerFunc {
	allowedOrigins := utils.GetAllowedOrigins()
	var cachedURL string

	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if allowedOrigins[origin] {
			c.Header("Access-Control-Allow-Origin", origin)
		}
		c.Header("Vary", "Origin")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Origin, Content-Type, Accept, Authorization, X-Frontend-Origin")

		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		// Auto-detect frontend URL dynamically and save to database settings if it is a trusted origin
		originUrl := utils.GetRequestOrigin(c.Request)
		if originUrl != "" && originUrl != cachedURL && allowedOrigins[originUrl] {
			go func(url string) {
				ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
				defer cancel()
				_, _ = db.Exec(ctx, `
					INSERT INTO app_settings(key, value, updated_at)
					VALUES('frontend_url', $1, NOW())
					ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
				`, url)
			}(originUrl)
			cachedURL = originUrl
		}

		c.Next()
	}
}
