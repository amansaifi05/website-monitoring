package server

import (
	"context"
	"log"
	"os"
	"time"

	"websage/backend/config"
	"websage/backend/internal/checker"
	"websage/backend/internal/controller"
	"websage/backend/internal/repository"
	"websage/backend/internal/router"
	"websage/backend/internal/scheduler"
	"websage/backend/internal/service"
	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
)

func Run() {
	if os.Getenv("GIN_MODE") == "" {
		gin.SetMode(gin.ReleaseMode)
	}

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("invalid configuration: %v", err)
	}
	utils.SetJWTSecret(cfg.JWTSecret)
	ctx := context.Background()

	db, err := config.ConnectPostgres(ctx, cfg)
	if err != nil {
		log.Fatalf("database connection failed: %v", err)
	}
	defer db.Close()

	if err := config.RunMigrations(ctx, db); err != nil {
		log.Fatalf("database migrations failed: %v", err)
	}

	monitorRepository := repository.NewMonitorRepository(db)
	settingsRepository := repository.NewSettingsRepository(db)
	incidentRepository := repository.NewIncidentRepository(db)
	recipientRepository := repository.NewRecipientRepository(db)
	notificationRepository := repository.NewNotificationRepository(db)
	userRepository := repository.NewUserRepository(db)
	if err := repository.BootstrapSoleSuperAdmin(ctx, db, cfg.InitialAdminEmail, cfg.InitialAdminPassword); err != nil {
		log.Fatalf("bootstrap initial administrator: %v", err)
	}
	passwordResetRepository := repository.NewPasswordResetRepository(db)
	slowResponseRepository := repository.NewSlowResponseRepository(db)

	settingsService := service.NewSettingsService(settingsRepository)
	subscriptionService := service.NewNotificationSubscriptionService(monitorRepository, notificationRepository, settingsRepository, cfg.FrontendURL)
	monitorService := service.NewMonitorService(monitorRepository, settingsService, subscriptionService)
	notificationService := service.NewNotificationService(settingsService, incidentRepository, recipientRepository, notificationRepository, monitorRepository, slowResponseRepository, subscriptionService, cfg.FrontendURL)
	userService := service.NewUserService(userRepository, passwordResetRepository, settingsService, cfg.FrontendURL, notificationRepository)

	httpChecker := checker.NewHTTPChecker(10 * time.Second)
	websiteService := service.NewWebsiteService(httpChecker)
	websiteController := controller.NewWebsiteController(websiteService)
	monitorController := controller.NewMonitorController(monitorService)
	settingsController := controller.NewSettingsController(settingsService)
	notificationController := controller.NewNotificationController(notificationService)
	authController := controller.NewAuthController(userService, db)
	userController := controller.NewUserController(userService)
	incidentController := controller.NewIncidentController(db)

	engine := router.New(websiteController, monitorController, settingsController, notificationController, authController, userController, incidentController, db)

	healthService := service.NewHealthService()
	monitorScheduler := scheduler.NewMonitorScheduler(monitorRepository, settingsService, notificationService, healthService, 5*time.Second)
	monitorScheduler.Start(ctx)

	notificationWorker := scheduler.NewNotificationWorker(notificationRepository, settingsService, monitorRepository, 5*time.Second, cfg.FrontendURL)
	notificationWorker.Start(ctx)

	log.Printf("Website Monitoring API listening on :%s", cfg.Port)
	if err := engine.Run(":" + cfg.Port); err != nil {
		log.Fatalf("server failed: %v", err)
	}
}
