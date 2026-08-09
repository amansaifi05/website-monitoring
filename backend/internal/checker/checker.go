package checker

import (
	"context"
	"time"
)

type Result struct {
	Website      string
	Status       string
	StatusCode   int
	ResponseTime time.Duration
	CheckedAt    time.Time
	Error        string
}

type WebsiteChecker interface {
	Check(ctx context.Context, rawURL string) (Result, error)
}
