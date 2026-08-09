package config

import (
	"os"
	"strconv"
	"time"
)

type Config struct {
	Port        string
	DatabaseURL string
	DBMaxConns  int32
	DBMinConns  int32
	DBMaxLife   time.Duration
	FrontendURL string
	JWTSecret   string
}

func Load() Config {
	return Config{
		Port:        env("PORT", "8080"),
		DatabaseURL: env("DATABASE_URL", "postgres://postgres:pradeep@localhost:5432/Websage?sslmode=disable"),
		DBMaxConns:  int32(envInt("DB_MAX_CONNS", 20)),
		DBMinConns:  int32(envInt("DB_MIN_CONNS", 2)),
		DBMaxLife:   time.Duration(envInt("DB_MAX_CONN_LIFETIME_MINUTES", 30)) * time.Minute,
		FrontendURL: env("FRONTEND_URL", "http://localhost:3000"),
		JWTSecret:   env("JWT_SECRET", "websage-super-secret-key-change-in-production"),
	}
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
