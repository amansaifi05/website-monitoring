package service

import (
	"context"
	"fmt"
	"net"
	"net/url"
	"strings"
	"time"

	"websage/backend/internal/checker"
	"websage/backend/internal/model"
	"websage/backend/internal/utils"
)

type HealthService interface {
	Evaluate(ctx context.Context, monitor model.Monitor) (model.HealthResult, error)
}

var isTesting = false

type healthService struct{}

func NewHealthService() HealthService {
	return &healthService{}
}

func (s *healthService) Evaluate(ctx context.Context, monitor model.Monitor) (model.HealthResult, error) {
	primaryRegion := monitor.MonitoringRegion
	if primaryRegion == "" {
		primaryRegion = "US-East"
	}

	// 1. Run primary check
	primaryResult, err := s.evaluateNode(ctx, monitor, primaryRegion)
	if err != nil {
		return model.HealthResult{}, err
	}

	// If primary check succeeds, overall status is UP.
	if primaryResult.OverallStatus == "UP" {
		s.enrichWithWHOIS(ctx, monitor, &primaryResult)
		return primaryResult, nil
	}

	// 2. If primary check fails, trigger checks from backup nodes concurrently
	backups := getBackupNodes(primaryRegion)
	
	type channelResult struct {
		region string
		res    model.HealthResult
	}
	ch := make(chan channelResult, len(backups))

	for _, region := range backups {
		go func(r string) {
			res, _ := s.evaluateNode(ctx, monitor, r)
			ch <- channelResult{region: r, res: res}
		}(region)
	}

	var backupResults []channelResult
	successCount := 0
	for i := 0; i < len(backups); i++ {
		res := <-ch
		backupResults = append(backupResults, res)
		if res.res.OverallStatus == "UP" {
			successCount++
		}
	}

	var finalResult model.HealthResult

	if successCount > 0 {
		// Degraded / Regional Outage (overall_status is UP)
		// We pick one of the successful backup checks as the base result
		for _, b := range backupResults {
			if b.res.OverallStatus == "UP" {
				finalResult = b.res
				break
			}
		}
		
		degradedCode := "REGIONAL_OUTAGE"
		degradedReason := "REGIONAL OUTAGE / DEGRADED"
		var details string
		if primaryResult.FailureDetails != nil {
			details = *primaryResult.FailureDetails
		} else if primaryResult.FailureReason != nil {
			details = *primaryResult.FailureReason
		} else {
			details = "Outage detected"
		}
		
		failedNodeText := fmt.Sprintf("%s (Primary): Down (Error: %s)", primaryRegion, details)
		suggestedAction := "Check your primary region network route, CDN settings, or origin servers."
		
		finalResult.OverallStatus = "UP"
		finalResult.FailureCode = &degradedCode
		finalResult.FailureReason = &degradedReason
		finalResult.FailureDetails = &failedNodeText
		finalResult.SuggestedAction = &suggestedAction
		finalResult.HealthScore = 90 // Minor warning
	} else {
		// Global Outage (overall_status is DOWN)
		// We use the primary failure as the base result
		finalResult = primaryResult
		
		var errMsgBuilder strings.Builder
		errMsgBuilder.WriteString("All checked regions failed. ")
		
		var primaryErr string
		if primaryResult.FailureDetails != nil {
			primaryErr = *primaryResult.FailureDetails
		} else {
			primaryErr = "Failed"
		}
		fmt.Fprintf(&errMsgBuilder, "%s (Primary): %s; ", primaryRegion, primaryErr)
		
		for _, b := range backupResults {
			var bErr string
			if b.res.FailureDetails != nil {
				bErr = *b.res.FailureDetails
			} else {
				bErr = "Failed"
			}
			fmt.Fprintf(&errMsgBuilder, "%s: %s; ", b.region, bErr)
		}
		
		aggDetails := errMsgBuilder.String()
		finalResult.OverallStatus = "DOWN"
		finalResult.FailureDetails = &aggDetails
	}

	// Always enrich with WHOIS at the end
	s.enrichWithWHOIS(ctx, monitor, &finalResult)

	return finalResult, nil
}

func (s *healthService) evaluateNode(ctx context.Context, monitor model.Monitor, region string) (model.HealthResult, error) {
	result := model.HealthResult{
		OverallStatus: "UP",
		HealthScore:   100,
	}

	// 1. Resolve host and port
	host, err := checker.ExtractHostname(monitor.URL)
	if err != nil {
		s.fillFailure(&result, "HTTP", "INVALID_URL", "Malformed Website URL", err.Error(), "Check that the URL is configured properly.", 0)
		return result, nil
	}

	// Mock simulation for testing regional degraded/success status offline:
	if isTesting && strings.Contains(monitor.URL, "websage-test-success") {
		result.OverallStatus = "UP"
		result.HealthScore = 100
		result.ResponseTimeMS = 50
		return result, nil
	}
	if isTesting && strings.Contains(monitor.URL, "websage-test-degraded") {
		if strings.EqualFold(strings.TrimSpace(region), strings.TrimSpace(monitor.MonitoringRegion)) {
			s.fillFailure(&result, "HTTP", "SIMULATED_FAILURE", "Simulated Regional Outage", "Primary region check simulated failure.", "No action needed, this is a test.", 0)
		} else {
			result.OverallStatus = "UP"
			result.HealthScore = 100
			result.ResponseTimeMS = 50
		}
		return result, nil
	}

	// 2. Determine target port based on scheme
	isHTTPS := strings.HasPrefix(strings.ToLower(monitor.URL), "https://")
	port := "80"
	if isHTTPS {
		port = "443"
	}
	u, errParse := url.Parse(monitor.URL)
	if errParse == nil && u.Port() != "" {
		port = u.Port()
	}

	dnsTimeout := time.Duration(monitor.DNSTimeout) * time.Second
	if dnsTimeout <= 0 {
		dnsTimeout = 5 * time.Second
	}

	sslTimeout := time.Duration(monitor.SSLTimeout) * time.Second
	if sslTimeout <= 0 {
		sslTimeout = 5 * time.Second
	}

	// 3. DNS Lookup Layer
	dnsRes := checker.CheckDNS(ctx, host, dnsTimeout)
	dnsTime := int(dnsRes.LookupTime.Milliseconds())
	result.DNSStatus = &dnsRes.Status
	result.DNSLookupTimeMS = &dnsTime

	if dnsRes.ResolvedIP != "" {
		result.DNSResolvedIP = &dnsRes.ResolvedIP
	}

	if dnsRes.Status != "SUCCESS" && dnsRes.Status != "MULTIPLE_IPS" {
		code := "DNS_" + dnsRes.Status
		s.fillFailure(&result, "DNS", code, "DNS Lookup "+dnsRes.Status, dnsRes.ErrorDetail, "Verify your DNS provider and name servers.", 0)
		return result, nil
	}

	// 4. TCP Check Layer
	tcpTimeout := time.Duration(monitor.Timeout) * time.Second
	if tcpTimeout <= 0 {
		tcpTimeout = 10 * time.Second
	}

	ipAddress := dnsRes.ResolvedIP
	if ipAddress == "" {
		ipAddress = host
	}
	addr := net.JoinHostPort(ipAddress, port)

	tcpStart := time.Now()
	conn, tcpErr := net.DialTimeout("tcp", addr, tcpTimeout)
	tcpDuration := time.Since(tcpStart)

	if tcpErr != nil {
		errStr := tcpErr.Error()
		if strings.Contains(errStr, "timeout") || strings.Contains(errStr, "i/o timeout") {
			s.fillFailure(&result, "TCP", "TCP_TIMEOUT", "TCP Timeout", errStr, "Check if the server firewall is blocking connection on port "+port+".", 0)
		} else if strings.Contains(errStr, "connection refused") {
			s.fillFailure(&result, "TCP", "TCP_REFUSED", "TCP Connection Refused", errStr, "Ensure your web server (Nginx/Apache/IIS) is active on port "+port+".", 0)
		} else {
			s.fillFailure(&result, "TCP", "TCP_UNREACHABLE", "Host Unreachable", errStr, "Verify server network routing and subnet configurations.", 0)
		}
		return result, nil
	}
	conn.Close()

	// 5. SSL/TLS Layer (If HTTPS)
	if isHTTPS {
		sslRes := checker.CheckSSL(ctx, host, sslTimeout)
		sslHandshakeTime := int(sslRes.HandshakeTime.Milliseconds())
		result.SSLStatus = &sslRes.Status
		result.SSLIssuer = &sslRes.Issuer
		result.SSLVersion = &sslRes.TLSVersion
		result.SSLCipherSuite = &sslRes.CipherSuite
		result.SSLHandshakeTimeMS = &sslHandshakeTime

		if !sslRes.ValidUntil.IsZero() {
			result.SSLValidUntil = &sslRes.ValidUntil
			daysRemaining := sslRes.DaysRemaining
			result.SSLDaysRemaining = &daysRemaining
		}

		if sslRes.Status == "Expired" {
			s.fillFailure(&result, "SSL", "SSL_EXPIRED", "Certificate Expired", sslRes.ErrorDetail, "Renew your SSL certificate immediately.", 0)
			return result, nil
		} else if sslRes.Status == "Hostname Mismatch" {
			s.fillFailure(&result, "SSL", "SSL_HOSTNAME_MISMATCH", "Certificate Hostname Mismatch", sslRes.ErrorDetail, "Configure your certificate SAN names to match the hostname.", 0)
			return result, nil
		} else if sslRes.Status == "Unknown Authority" {
			s.fillFailure(&result, "SSL", "SSL_UNKNOWN_AUTHORITY", "Certificate Unknown Authority", sslRes.ErrorDetail, "Install a trusted root CA signed certificate or fix the intermediate certificate chain.", 0)
			return result, nil
		} else if sslRes.Status == "Invalid Certificate" {
			s.fillFailure(&result, "SSL", "SSL_INVALID_CERTIFICATE", "Invalid Certificate", sslRes.ErrorDetail, "Re-issue a valid SSL certificate.", 0)
			return result, nil
		} else if sslRes.Status == "Handshake Failed" {
			s.fillFailure(&result, "SSL", "SSL_HANDSHAKE_FAILED", "SSL Handshake Failed", sslRes.ErrorDetail, "Check TLS version compatibility and cipher suites.", 0)
			return result, nil
		} else if sslRes.Status == "Critical" {
			result.HealthScore = 90
		} else if sslRes.Status == "Expiring Soon" {
			result.HealthScore = 95
		}
	} else {
		notApplicable := "N/A"
		result.SSLStatus = &notApplicable
	}

	// 6. HTTP Health Validation Layer
	httpTimeout := time.Duration(monitor.Timeout) * time.Second
	if httpTimeout <= 0 {
		httpTimeout = 10 * time.Second
	}

	httpRes := checker.CheckHTTP(ctx, monitor.URL, httpTimeout, "", "")
	result.HTTPStatusCode = &httpRes.StatusCode
	result.HTTPResponseSize = &httpRes.ResponseSize
	result.HTTPRedirectCount = &httpRes.RedirectCount
	result.HTTPFinalURL = &httpRes.FinalURL
	totalTimeMS := int((dnsRes.LookupTime + tcpDuration + httpRes.ResponseTime).Milliseconds())
	if result.SSLHandshakeTimeMS != nil {
		totalTimeMS += *result.SSLHandshakeTimeMS
	}
	result.ResponseTimeMS = totalTimeMS

	if httpRes.Status == "DOWN" {
		category := "HTTP"
		code := fmt.Sprintf("HTTP_%d", httpRes.StatusCode)
		reason := fmt.Sprintf("HTTP %d Error", httpRes.StatusCode)
		details := httpRes.ErrorDetail
		action := "Check web server application health and backend service logs."

		if httpRes.StatusCode == 408 || strings.Contains(details, "Timeout") {
			code = "HTTP_TIMEOUT"
			reason = "HTTP Request Timeout"
			action = "Optimize web page load speeds, resource scaling, or increase check timeout."
		} else if httpRes.StatusCode == 404 {
			code = "HTTP_404_HOMEPAGE"
			reason = "Homepage Not Found"
			action = "Restore your homepage file index or rewrite path configurations."
		} else if details == "Empty Response Body" {
			code = "HTTP_EMPTY"
			reason = "Empty Response"
			action = "Investigate if your web application returns zero-byte responses."
		} else if httpRes.StatusCode >= 500 {
			if httpRes.StatusCode == 500 {
				code = "HTTP_500"
				reason = "HTTP 500 Internal Error"
			} else if httpRes.StatusCode == 502 {
				code = "HTTP_502"
				reason = "HTTP 502 Bad Gateway"
				action = "Check proxy server configs (Nginx, Cloudflare) and backend listeners."
			} else if httpRes.StatusCode == 503 {
				code = "HTTP_503"
				reason = "HTTP 503 Service Unavailable"
				action = "Check if your host backend is under heavy load or maintenance mode."
			} else if httpRes.StatusCode == 504 {
				code = "HTTP_504"
				reason = "Gateway Timeout"
				action = "Optimize downstream database calls and reverse proxy timeouts."
			}
		}

		s.fillFailure(&result, category, code, reason, details, action, 0)
		return result, nil
	}

	// 7. Performance Check Layer
	if monitor.ResponseTimeThreshold > 0 && result.ResponseTimeMS > monitor.ResponseTimeThreshold {
		result.IsSlow = true
		if result.HealthScore > 70 {
			result.HealthScore = 70
		}
	}

	return result, nil
}

func (s *healthService) enrichWithWHOIS(ctx context.Context, monitor model.Monitor, result *model.HealthResult) {
	var dnsExpDate *time.Time
	var dnsRegStatus string = "Unknown"
	var dnsDaysRemaining *int

	needWhois := true
	if monitor.DNSExpirationDate != nil {
		dnsExpDate = monitor.DNSExpirationDate
		if monitor.LastCheckedAt != nil && time.Since(*monitor.LastCheckedAt) < 24*time.Hour {
			needWhois = false
		}
	}

	if needWhois {
		domainName := utils.GetDomainName(monitor.URL)
		if domainName != "" {
			parsedDate, err := utils.GetDomainExpirationDate(ctx, domainName)
			if err == nil && parsedDate != nil {
				dnsExpDate = parsedDate
			}
		}
	}

	if dnsExpDate != nil {
		days := int(time.Until(*dnsExpDate).Hours() / 24)
		dnsDaysRemaining = &days
		
		if days < 0 {
			dnsRegStatus = "Expired"
		} else if days < 7 {
			dnsRegStatus = "Critical"
		} else if days < 30 {
			dnsRegStatus = "Expiring Soon"
		} else {
			dnsRegStatus = "Valid"
		}
	}

	result.DNSExpirationDate = dnsExpDate
	result.DNSRegistrationStatus = &dnsRegStatus
	result.DNSDaysRemaining = dnsDaysRemaining
}

func getBackupNodes(primaryRegion string) []string {
	allNodes := []string{"US-East", "EU-West", "AP-South"}
	primaryClean := strings.TrimSpace(strings.ToLower(primaryRegion))
	
	var backups []string
	for _, node := range allNodes {
		if strings.TrimSpace(strings.ToLower(node)) != primaryClean {
			backups = append(backups, node)
		}
	}
	if len(backups) < 2 {
		if primaryClean != "us-east" {
			backups = append(backups, "US-East")
		}
		if primaryClean != "eu-west" {
			backups = append(backups, "EU-West")
		}
		if primaryClean != "ap-south" && len(backups) < 2 {
			backups = append(backups, "AP-South")
		}
	}
	if len(backups) > 2 {
		return backups[:2]
	}
	return backups
}

func (s *healthService) fillFailure(r *model.HealthResult, category, code, reason, details, action string, score int) {
	r.OverallStatus = "DOWN"
	r.FailureCategory = &category
	r.FailureCode = &code
	r.FailureReason = &reason
	r.FailureDetails = &details
	r.SuggestedAction = &action
	r.HealthScore = score
}

