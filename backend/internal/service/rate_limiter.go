package service

import (
	"sync"
	"time"
)

// rateLimiter provides a simple in-memory sliding-window rate limiter.
// It is safe for concurrent use. Each unique key gets its own bucket of
// timestamped requests. Buckets older than the window are pruned on each
// Check call, keeping memory usage bounded.
//
// For multi-instance deployments, replace this with a Redis-backed
// implementation (e.g. INCR + EXPIRE or a sorted-set sliding window).
type rateLimiter struct {
	mu      sync.Mutex
	buckets map[string][]time.Time
}

func newRateLimiter() *rateLimiter {
	return &rateLimiter{buckets: make(map[string][]time.Time)}
}

// Check returns true if the key is within the allowed limit for the given
// window, and records the current request. Returns false if the limit is
// exceeded (caller should silently drop or return a generic response).
func (r *rateLimiter) Check(key string, limit int, window time.Duration) bool {
	r.mu.Lock()
	defer r.mu.Unlock()

	now := time.Now()
	cutoff := now.Add(-window)

	// Prune old entries
	existing := r.buckets[key]
	pruned := existing[:0]
	for _, t := range existing {
		if t.After(cutoff) {
			pruned = append(pruned, t)
		}
	}

	if len(pruned) >= limit {
		r.buckets[key] = pruned
		return false
	}

	r.buckets[key] = append(pruned, now)
	return true
}
