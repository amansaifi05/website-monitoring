package utils

import (
	"errors"
	"net"
	"net/url"
	"strings"
)

var ErrInvalidURL = errors.New("invalid URL")
var ErrValidation = errors.New("validation failed")

type InvalidURLError struct {
	Message string
}

func (e InvalidURLError) Error() string {
	return e.Message
}

func (e InvalidURLError) Unwrap() error {
	return ErrInvalidURL
}

type FieldValidationError struct {
	Field   string
	Message string
}

func (e FieldValidationError) Error() string {
	return e.Message
}

func (e FieldValidationError) Unwrap() error {
	return ErrValidation
}

func ValidationError(field string, message string) FieldValidationError {
	return FieldValidationError{Field: field, Message: message}
}

func ValidatePublicURL(rawURL string) (string, error) {
	trimmedURL := strings.TrimSpace(rawURL)
	if trimmedURL == "" {
		return "", InvalidURLError{Message: "URL is required"}
	}

	parsedURL, err := url.ParseRequestURI(trimmedURL)
	if err != nil || parsedURL.Scheme == "" || parsedURL.Host == "" {
		return "", InvalidURLError{Message: "Enter a valid URL including http:// or https://"}
	}

	if parsedURL.Scheme != "http" && parsedURL.Scheme != "https" {
		return "", InvalidURLError{Message: "Only http and https URLs are supported"}
	}

	host := strings.ToLower(parsedURL.Hostname())
	if host == "" {
		return "", InvalidURLError{Message: "Enter a valid hostname"}
	}

	if host == "localhost" {
		return "", InvalidURLError{Message: "Localhost URLs are not supported"}
	}

	if ip := net.ParseIP(host); ip != nil && ip.IsLoopback() {
		return "", InvalidURLError{Message: "Localhost URLs are not supported"}
	}

	if !strings.Contains(host, ".") {
		return "", InvalidURLError{Message: "Enter a public website URL"}
	}

	return parsedURL.String(), nil
}
