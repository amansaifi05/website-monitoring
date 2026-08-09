package checker

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"fmt"
	"net"
	"strings"
	"time"
)

type SSLResult struct {
	Issuer         string
	Subject        string
	SAN            []string
	ValidFrom      time.Time
	ValidUntil     time.Time
	DaysRemaining  int
	TLSVersion     string
	CipherSuite    string
	HandshakeTime  time.Duration
	Status         string
	ErrorDetail    string
}

func getTLSVersionName(version uint16) string {
	switch version {
	case tls.VersionTLS10:
		return "TLS 1.0"
	case tls.VersionTLS11:
		return "TLS 1.1"
	case tls.VersionTLS12:
		return "TLS 1.2"
	case tls.VersionTLS13:
		return "TLS 1.3"
	default:
		return fmt.Sprintf("TLS Unknown (0x%04X)", version)
	}
}

func CheckSSL(ctx context.Context, host string, timeout time.Duration) SSLResult {
	result := SSLResult{
		Status: "Handshake Failed",
	}

	dialer := &net.Dialer{
		Timeout: timeout,
	}

	addr := net.JoinHostPort(host, "443")

	// 1. Try secure connection first
	startSecure := time.Now()
	connSecure, errSecure := tls.DialWithDialer(dialer, "tcp", addr, &tls.Config{
		ServerName: host,
	})
	secureDuration := time.Since(startSecure)

	if errSecure == nil {
		defer connSecure.Close()
		state := connSecure.ConnectionState()
		if len(state.PeerCertificates) > 0 {
			cert := state.PeerCertificates[0]
			days := int(time.Until(cert.NotAfter).Hours() / 24)

			result.Issuer = cert.Issuer.CommonName
			if result.Issuer == "" {
				result.Issuer = cert.Issuer.String()
			}
			result.Subject = cert.Subject.CommonName
			if result.Subject == "" {
				result.Subject = cert.Subject.String()
			}
			result.SAN = cert.DNSNames
			result.ValidFrom = cert.NotBefore
			result.ValidUntil = cert.NotAfter
			result.DaysRemaining = days
			result.TLSVersion = getTLSVersionName(state.Version)
			result.CipherSuite = tls.CipherSuiteName(state.CipherSuite)
			result.HandshakeTime = secureDuration

			if days < 0 {
				result.Status = "Expired"
			} else if days <= 7 {
				result.Status = "Critical"
			} else if days <= 30 {
				result.Status = "Expiring Soon"
			} else {
				result.Status = "Healthy"
			}
			return result
		}
	}

	// 2. If secure failed, do insecure connection to inspect cert details
	startInsecure := time.Now()
	connInsecure, errInsecure := tls.DialWithDialer(dialer, "tcp", addr, &tls.Config{
		ServerName:         host,
		InsecureSkipVerify: true,
	})
	insecureDuration := time.Since(startInsecure)

	if errInsecure != nil {
		result.ErrorDetail = errInsecure.Error()
		if errors.Is(errInsecure, context.DeadlineExceeded) || strings.Contains(errInsecure.Error(), "timeout") {
			result.Status = "Handshake Failed"
			result.ErrorDetail = "Handshake Timeout: " + errInsecure.Error()
		} else {
			result.Status = "Handshake Failed"
		}
		return result
	}
	defer connInsecure.Close()

	state := connInsecure.ConnectionState()
	if len(state.PeerCertificates) == 0 {
		result.Status = "Invalid Certificate"
		result.ErrorDetail = "No certificates presented by server"
		return result
	}

	cert := state.PeerCertificates[0]
	days := int(time.Until(cert.NotAfter).Hours() / 24)

	result.Issuer = cert.Issuer.CommonName
	if result.Issuer == "" {
		result.Issuer = cert.Issuer.String()
	}
	result.Subject = cert.Subject.CommonName
	if result.Subject == "" {
		result.Subject = cert.Subject.String()
	}
	result.SAN = cert.DNSNames
	result.ValidFrom = cert.NotBefore
	result.ValidUntil = cert.NotAfter
	result.DaysRemaining = days
	result.TLSVersion = getTLSVersionName(state.Version)
	result.CipherSuite = tls.CipherSuiteName(state.CipherSuite)
	result.HandshakeTime = insecureDuration

	// Determine specific validation failure category
	if time.Now().After(cert.NotAfter) {
		result.Status = "Expired"
		result.ErrorDetail = fmt.Sprintf("Certificate expired on %s", cert.NotAfter.Format("2006-01-02"))
	} else if time.Now().Before(cert.NotBefore) {
		result.Status = "Invalid Certificate"
		result.ErrorDetail = fmt.Sprintf("Certificate not valid until %s", cert.NotBefore.Format("2006-01-02"))
	} else if errVerify := cert.VerifyHostname(host); errVerify != nil {
		result.Status = "Hostname Mismatch"
		result.ErrorDetail = errVerify.Error()
	} else {
		// Verify chain validation error (e.g. unknown authority)
		var unknownAuthErr x509.UnknownAuthorityError
		if errors.As(errSecure, &unknownAuthErr) || strings.Contains(errSecure.Error(), "authority") || strings.Contains(errSecure.Error(), "unknown") {
			result.Status = "Unknown Authority"
			result.ErrorDetail = errSecure.Error()
		} else {
			result.Status = "Invalid Certificate"
			result.ErrorDetail = errSecure.Error()
		}
	}

	return result
}
