package utils

import (
	"fmt"
	"time"

	"websage/backend/internal/model"

	"github.com/gin-gonic/gin"
)

func JSONError(c *gin.Context, statusCode int, message string) {
	c.JSON(statusCode, model.ErrorResponse{Error: message})
}

func FormatMilliseconds(duration time.Duration) string {
	return fmt.Sprintf("%dms", duration.Milliseconds())
}
