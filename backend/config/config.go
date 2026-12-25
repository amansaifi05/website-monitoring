package config

import (
	"bufio"
	"fmt"
	"net/mail"
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	Port                 string
	DatabaseURL          string
	DBMaxConns           int32
	DBMinConns           int32
	DBMaxLife            time.Duration
	FrontendURL          string
	JWTSecret            string
	InitialAdminEmail    string
	InitialAdminPassword string
}

func Load() (Config, error) {
	// Loading this optional file makes `go run .` convenient locally. Values
	// already supplied by the environment (including Docker) always win.
	loadDotEnv(".env")

	cfg := Config{
		Port:                 env("PORT", "8080"),
		DatabaseURL:          env("DATABASE_URL", ""),
		DBMaxConns:           int32(envInt("DB_MAX_CONNS", 20)),
		DBMinConns:           int32(envInt("DB_MIN_CONNS", 2)),
		DBMaxLife:            time.Duration(envInt("DB_MAX_CONN_LIFETIME_MINUTES", 30)) * time.Minute,
		FrontendURL:          env("FRONTEND_URL", "http://localhost:3000"),
		JWTSecret:            env("JWT_SECRET", ""),
		InitialAdminEmail:    env("INITIAL_ADMIN_EMAIL", ""),
		InitialAdminPassword: env("INITIAL_ADMIN_PASSWORD", ""),
	}

	if cfg.DatabaseURL == "" {
		return Config{}, fmt.Errorf("DATABASE_URL is required")
	}
	if len(cfg.JWTSecret) < 32 {
		return Config{}, fmt.Errorf("JWT_SECRET must be at least 32 characters")
	}
	if _, err := mail.ParseAddress(cfg.InitialAdminEmail); err != nil {
		return Config{}, fmt.Errorf("INITIAL_ADMIN_EMAIL must be a valid email address")
	}
	if len(cfg.InitialAdminPassword) < 8 {
		return Config{}, fmt.Errorf("INITIAL_ADMIN_PASSWORD must be at least 8 characters")
	}
	return cfg, nil
}

func env(key, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}

func envInt(key string, fallback int) int {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return fallback
	}
	return parsed
}

func loadDotEnv(path string) {
	file, err := os.Open(path)
	if err != nil {
		return
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, value, ok := strings.Cut(line, "=")
		if !ok || strings.TrimSpace(key) == "" {
			continue
		}
		key = strings.TrimSpace(key)
		if _, exists := os.LookupEnv(key); exists {
			continue
		}
		value = strings.Trim(strings.TrimSpace(value), "\"'")
		_ = os.Setenv(key, value)
	}
}
