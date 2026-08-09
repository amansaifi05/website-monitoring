package utils

import (
	"context"
	"fmt"
	"io"
	"net"
	"net/url"
	"regexp"
	"strings"
	"time"
)

var (
	expiryRegexes = []*regexp.Regexp{
		regexp.MustCompile(`(?i)Registry Expiry Date:\s*([^\r\n]+)`),
		regexp.MustCompile(`(?i)Registrar Registration Expiration Date:\s*([^\r\n]+)`),
		regexp.MustCompile(`(?i)Expiration Date:\s*([^\r\n]+)`),
		regexp.MustCompile(`(?i)expires on:\s*([^\r\n]+)`),
		regexp.MustCompile(`(?i)Expiry Date:\s*([^\r\n]+)`),
		regexp.MustCompile(`(?i)expires:\s*([^\r\n]+)`),
	}
)

func QueryWhois(ctx context.Context, domain string) (string, error) {
	domain = strings.TrimSpace(strings.ToLower(domain))
	
	parts := strings.Split(domain, ".")
	if len(parts) < 2 {
		return "", fmt.Errorf("invalid domain name")
	}
	tld := parts[len(parts)-1]
	
	whoisServer := "whois.iana.org"
	switch tld {
	case "com", "net":
		whoisServer = "whois.verisign-grs.com"
	case "org":
		whoisServer = "whois.pir.org"
	case "info":
		whoisServer = "whois.afilias-grs.info"
	case "in":
		whoisServer = "whois.registry.in"
	case "io":
		whoisServer = "whois.nic.io"
	case "co":
		whoisServer = "whois.nic.co"
	}

	dialer := net.Dialer{Timeout: 5 * time.Second}
	conn, err := dialer.DialContext(ctx, "tcp", whoisServer+":43")
	if err != nil {
		return "", fmt.Errorf("dial whois server %s: %w", whoisServer, err)
	}
	defer conn.Close()

	_, err = conn.Write([]byte(domain + "\r\n"))
	if err != nil {
		return "", fmt.Errorf("write to whois server: %w", err)
	}

	res, err := io.ReadAll(conn)
	if err != nil {
		return "", fmt.Errorf("read whois response: %w", err)
	}

	responseStr := string(res)

	if whoisServer == "whois.iana.org" {
		referRe := regexp.MustCompile(`(?i)refer:\s*([^\r\n]+)`)
		match := referRe.FindStringSubmatch(responseStr)
		if len(match) > 1 {
			referServer := strings.TrimSpace(match[1])
			if referServer != "" {
				return queryDirectWhois(ctx, domain, referServer)
			}
		}
	}

	return responseStr, nil
}

func queryDirectWhois(ctx context.Context, domain, server string) (string, error) {
	dialer := net.Dialer{Timeout: 5 * time.Second}
	conn, err := dialer.DialContext(ctx, "tcp", server+":43")
	if err != nil {
		return "", fmt.Errorf("dial direct whois server %s: %w", server, err)
	}
	defer conn.Close()

	_, err = conn.Write([]byte(domain + "\r\n"))
	if err != nil {
		return "", fmt.Errorf("write to whois: %w", err)
	}

	res, err := io.ReadAll(conn)
	if err != nil {
		return "", fmt.Errorf("read whois response: %w", err)
	}
	return string(res), nil
}

func GetDomainExpirationDate(ctx context.Context, domain string) (*time.Time, error) {
	raw, err := QueryWhois(ctx, domain)
	if err != nil {
		return nil, err
	}

	for _, re := range expiryRegexes {
		match := re.FindStringSubmatch(raw)
		if len(match) > 1 {
			dateStr := strings.TrimSpace(match[1])
			formats := []string{
				time.RFC3339,
				"2006-01-02T15:04:05Z",
				"2006-01-02 15:04:05",
				"02-Jan-2006",
				"2006-01-02",
				"02/01/2006",
				"02.01.2006",
				"2006.01.02",
				"2006/01/02",
				"Mon Jan 02 15:04:05 MST 2006",
				"Mon Jan 02 15:04:05 2006",
				"2006-01-02T15:04:05.000Z",
			}
			for _, f := range formats {
				t, err := time.Parse(f, dateStr)
				if err == nil {
					return &t, nil
				}
			}
		}
	}

	return nil, fmt.Errorf("failed to parse expiration date from WHOIS response")
}

func GetDomainName(urlStr string) string {
	if !strings.Contains(urlStr, "://") {
		urlStr = "http://" + urlStr
	}
	parsed, err := url.Parse(urlStr)
	if err != nil {
		return ""
	}
	host := parsed.Hostname()
	
	parts := strings.Split(host, ".")
	if len(parts) > 2 {
		secLast := parts[len(parts)-2]
		if len(secLast) <= 3 && len(parts) >= 3 {
			return strings.Join(parts[len(parts)-3:], ".")
		}
		return strings.Join(parts[len(parts)-2:], ".")
	}
	return host
}
