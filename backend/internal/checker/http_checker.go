package checker

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"websage/backend/internal/utils"
)

type HTTPResult struct {
	StatusCode    int
	ResponseTime  time.Duration
	Headers       map[string][]string
	ResponseSize  int
	ResponseBody  string
	RedirectCount int
	FinalURL      string
	ErrorDetail   string
	Status        string // UP or DOWN
}

func CheckHTTP(ctx context.Context, rawURL string, timeout time.Duration, expectedKeyword, unexpectedKeyword string) HTTPResult {
	result := HTTPResult{
		Status:   "DOWN",
		FinalURL: rawURL,
	}

	normalizedURL, err := utils.ValidatePublicURL(rawURL)
	if err != nil {
		result.ErrorDetail = "Invalid URL: " + err.Error()
		return result
	}
	result.FinalURL = normalizedURL

	var redirectCount int
	client := &http.Client{
		Timeout: timeout,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 10 {
				return errors.New("stopped after 10 redirects")
			}
			redirectCount = len(via)
			return nil
		},
		Transport: &http.Transport{
			TLSClientConfig: &tls.Config{InsecureSkipVerify: true}, // Bypass TLS check here because TLS has its own step
		},
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, normalizedURL, nil)
	if err != nil {
		result.ErrorDetail = "Create request failed: " + err.Error()
		return result
	}
	req.Header.Set("User-Agent", "Website-Monitoring-Checker/2.0")

	start := time.Now()
	resp, err := client.Do(req)
	elapsed := time.Since(start)
	result.ResponseTime = elapsed

	if err != nil {
		result.ErrorDetail = err.Error()
		if errors.Is(err, context.DeadlineExceeded) || strings.Contains(err.Error(), "timeout") || strings.Contains(err.Error(), "Client.Timeout") {
			result.StatusCode = http.StatusRequestTimeout
			result.ErrorDetail = "HTTP Request Timeout"
		} else {
			result.StatusCode = 0
		}
		return result
	}
	defer resp.Body.Close()

	result.StatusCode = resp.StatusCode
	result.RedirectCount = redirectCount
	if resp.Request != nil && resp.Request.URL != nil {
		result.FinalURL = resp.Request.URL.String()
	}

	// Capture headers
	result.Headers = make(map[string][]string)
	for k, v := range resp.Header {
		result.Headers[k] = v
	}

	// Read body up to 512KB to avoid excessive memory consumption
	bodyBytes, err := io.ReadAll(io.LimitReader(resp.Body, 512*1024))
	if err != nil {
		result.ErrorDetail = "Read body failed: " + err.Error()
		return result
	}

	result.ResponseSize = len(bodyBytes)
	result.ResponseBody = string(bodyBytes)

	// Determine status based on HTTP Status Rules
	status := "DOWN"
	path := ""
	parsedFinalURL, errParse := url.Parse(result.FinalURL)
	if errParse == nil {
		path = parsedFinalURL.Path
	}

	isHomepage := path == "" || path == "/" || strings.HasSuffix(path, "/index.html") || strings.HasSuffix(path, "/index.php") || strings.HasSuffix(path, "/index.htm")

	if resp.StatusCode >= 200 && resp.StatusCode < 300 {
		status = "UP"
	} else if resp.StatusCode >= 300 && resp.StatusCode < 400 {
		status = "UP" // followed redirect successfully
	} else if resp.StatusCode == 401 {
		status = "UP" // Authentication Required is UP
	} else if resp.StatusCode == 403 {
		status = "UP" // Access Denied is UP
	} else if resp.StatusCode == 404 {
		if isHomepage {
			status = "DOWN" // Homepage 404 is DOWN
		} else {
			status = "UP" // Sub-path 404 is UP
		}
	} else if resp.StatusCode == 429 {
		status = "UP" // Rate Limited is UP
	} else if resp.StatusCode == 408 {
		status = "DOWN" // Request Timeout is DOWN
	} else if resp.StatusCode >= 500 {
		status = "DOWN" // 5xx Server Error is DOWN
	}

	// Rule: Empty body is DOWN
	if len(bodyBytes) == 0 && (resp.StatusCode < 300 || resp.StatusCode == 404) {
		status = "DOWN"
		result.ErrorDetail = "Empty Response Body"
	}

	// Content validation checks
	if status == "UP" {
		if expectedKeyword != "" && !strings.Contains(result.ResponseBody, expectedKeyword) {
			status = "DOWN"
			result.ErrorDetail = fmt.Sprintf("Content Validation Failed: Expected keyword '%s' not found", expectedKeyword)
		}
		if unexpectedKeyword != "" && strings.Contains(result.ResponseBody, unexpectedKeyword) {
			status = "DOWN"
			result.ErrorDetail = fmt.Sprintf("Content Validation Failed: Unexpected keyword '%s' found", unexpectedKeyword)
		}
	}

	result.Status = status
	return result
}

// Preserve existing types for compatibility
var ErrTimeout = errors.New("website check timed out")

type HTTPChecker struct {
	client *http.Client
}

func NewHTTPChecker(timeout time.Duration) *HTTPChecker {
	return &HTTPChecker{
		client: &http.Client{
			Timeout: timeout,
		},
	}
}



func (c *HTTPChecker) Check(ctx context.Context, rawURL string) (Result, error) {
	res := CheckHTTP(ctx, rawURL, c.client.Timeout, "", "")
	checkedAt := time.Now().UTC()
	status := "DOWN"
	if res.Status == "UP" {
		status = "UP"
	}
	return Result{
		Website:      res.FinalURL,
		Status:       status,
		StatusCode:   res.StatusCode,
		ResponseTime: res.ResponseTime,
		CheckedAt:    checkedAt,
		Error:        res.ErrorDetail,
	}, nil
}
