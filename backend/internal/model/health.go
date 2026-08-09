package model

import "time"

type HealthResult struct {
	OverallStatus      string     `json:"overall_status"`
	DNSResolvedIP      *string    `json:"dns_resolved_ip"`
	DNSLookupTimeMS    *int       `json:"dns_lookup_time_ms"`
	DNSStatus          *string    `json:"dns_status"`
	SSLStatus          *string    `json:"ssl_status"`
	SSLIssuer          *string    `json:"ssl_issuer"`
	SSLValidUntil      *time.Time `json:"ssl_valid_until"`
	SSLDaysRemaining   *int       `json:"ssl_days_remaining"`
	SSLHandshakeTimeMS *int       `json:"ssl_handshake_time_ms"`
	SSLVersion         *string    `json:"ssl_version"`
	SSLCipherSuite     *string    `json:"ssl_cipher_suite"`
	HTTPStatusCode     *int       `json:"http_status_code"`
	HTTPResponseSize   *int       `json:"http_response_size"`
	HTTPRedirectCount  *int       `json:"http_redirect_count"`
	HTTPFinalURL       *string    `json:"http_final_url"`
	FailureReason      *string    `json:"failure_reason"`
	FailureCategory    *string    `json:"failure_category"`
	FailureCode        *string    `json:"failure_code"`
	FailureDetails     *string    `json:"failure_details"`
	SuggestedAction    *string    `json:"suggested_action"`
	HealthScore        int        `json:"health_score"`
	ResponseTimeMS     int        `json:"response_time_ms"`
	IsSlow             bool       `json:"is_slow"`
	DNSExpirationDate  *time.Time `json:"dns_expiration_date"`
	DNSRegistrationStatus *string    `json:"dns_registration_status"`
	DNSDaysRemaining   *int       `json:"dns_days_remaining"`
}
