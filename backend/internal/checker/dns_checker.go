package checker

import (
	"context"
	"net"
	"net/url"
	"strings"
	"time"
)

type DNSResult struct {
	ResolvedIP  string
	LookupTime  time.Duration
	RecordType  string
	Resolver    string
	Status      string
	Timestamp   time.Time
	ErrorDetail string
}

func ExtractHostname(rawURL string) (string, error) {
	if !strings.Contains(rawURL, "://") {
		rawURL = "http://" + rawURL
	}
	u, err := url.Parse(rawURL)
	if err != nil {
		return "", err
	}
	host := u.Host
	// Remove port if present
	if strings.Contains(host, ":") {
		h, _, err := net.SplitHostPort(host)
		if err == nil {
			host = h
		}
	}
	return host, nil
}

func CheckDNS(ctx context.Context, host string, timeout time.Duration) DNSResult {
	timestamp := time.Now()
	resolver := &net.Resolver{
		PreferGo: true,
	}

	dnsCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	start := time.Now()
	ips, err := resolver.LookupHost(dnsCtx, host)
	lookupTime := time.Since(start)

	result := DNSResult{
		RecordType: "A",
		Resolver:   "System Default",
		Timestamp:  timestamp,
		LookupTime: lookupTime,
	}

	if err != nil {
		result.ErrorDetail = err.Error()
		if dnsCtx.Err() == context.DeadlineExceeded || strings.Contains(err.Error(), "timeout") || strings.Contains(err.Error(), "i/o timeout") {
			result.Status = "TIMEOUT"
		} else if strings.Contains(err.Error(), "no such host") {
			result.Status = "NXDOMAIN"
		} else if strings.Contains(err.Error(), "server misbehavior") || strings.Contains(err.Error(), "servfail") {
			result.Status = "SERVFAIL"
		} else if strings.Contains(err.Error(), "refused") {
			result.Status = "REFUSED"
		} else {
			result.Status = "INVALID_RESPONSE"
		}
		return result
	}

	if len(ips) == 0 {
		result.Status = "NO_RECORDS"
		result.ErrorDetail = "No A/AAAA records returned"
		return result
	}

	result.ResolvedIP = ips[0]
	if len(ips) > 1 {
		result.Status = "MULTIPLE_IPS"
	} else {
		result.Status = "SUCCESS"
	}

	return result
}
