package router

import (
	"net/http"

	"websage/backend/internal/controller"
	"websage/backend/internal/middleware"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

func New(
	websiteController *controller.WebsiteController,
	monitorController *controller.MonitorController,
	settingsController *controller.SettingsController,
	notificationController controller.NotificationController,
	authController *controller.AuthController,
	userController *controller.UserController,
	incidentController *controller.IncidentController,
	db *pgxpool.Pool,
) *gin.Engine {
	engine := gin.New()
	engine.Use(middleware.Recovery(), middleware.Logger(), middleware.CORS(db))

	engine.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	v1 := engine.Group("/api/v1")
	{
		// Public Auth routes
		v1.POST("/auth/login", authController.Login)
		v1.POST("/auth/set-password", authController.SetPassword)
		v1.POST("/auth/forgot-password", authController.ForgotPassword)
		v1.POST("/auth/reset-password", authController.ResetPassword)

		// Protected routes
		protected := v1.Group("")
		protected.Use(middleware.Auth(db))
		{
			protected.GET("/auth/me", authController.Me)
			protected.POST("/auth/logout", authController.Logout)

			protected.POST("/check", websiteController.Check)
			protected.POST("/monitors", monitorController.Create)
			protected.GET("/monitors", monitorController.List)
			protected.GET("/monitors/:id", monitorController.GetByID)
			protected.PUT("/monitors/:id", monitorController.Update)
			protected.DELETE("/monitors/:id", monitorController.Delete)
			protected.GET("/dashboard/stats", monitorController.Stats)
			protected.GET("/activity", monitorController.Activity)
			protected.GET("/incidents", incidentController.List)
			protected.GET("/settings", settingsController.Get)
			protected.PUT("/settings", settingsController.Update)

			// Notifications routes
			protected.GET("/notifications/settings", notificationController.GetSettings)
			protected.PUT("/notifications/settings", notificationController.UpdateSettings)
			protected.POST("/notifications/test", notificationController.SendTestEmail)
			protected.GET("/notifications/recipients", notificationController.ListRecipients)
			protected.POST("/notifications/recipients", notificationController.AddRecipient)
			protected.DELETE("/notifications/recipients/:id", notificationController.DeleteRecipient)
			protected.GET("/notifications/history", notificationController.GetHistory)

			// Super Admin only routes
			adminOnly := protected.Group("")
			adminOnly.Use(middleware.RequireRole("SUPER_ADMIN"))
			{
				adminOnly.GET("/users", userController.List)
				adminOnly.POST("/users/invite", userController.Invite)
				adminOnly.DELETE("/users/:id", userController.Delete)
			}
		}
	}

	return engine
}
