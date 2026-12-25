package service

import (
	"context"
	"net/http"
	"net/url"
	"testing"
	"time"

	"websage/backend/internal/model"
	"websage/backend/internal/utils"
)

// Mock UserRepository for testing InviteUser
type mockUserRepository struct {
	createdUser model.User
}

func (m *mockUserRepository) CreateInvite(ctx context.Context, email, role, token string, expiresAt time.Time) (model.User, error) {
	u := model.User{
		ID:        "user-123",
		Email:     email,
		Role:      role,
		Status:    "INVITED",
		CreatedAt: time.Now(),
	}
	m.createdUser = u
	return u, nil
}

func (m *mockUserRepository) GetByEmail(ctx context.Context, email string) (model.User, error) {
	return model.User{}, nil
}

func (m *mockUserRepository) GetByID(ctx context.Context, id string) (model.User, error) {
	return model.User{}, nil
}

func (m *mockUserRepository) GetByInviteToken(ctx context.Context, token string) (model.User, error) {
	return model.User{}, nil
}

func (m *mockUserRepository) ActivateUser(ctx context.Context, id string, passwordHash string) error {
	return nil
}

func (m *mockUserRepository) List(ctx context.Context) ([]model.User, error) {
	return nil, nil
}

func (m *mockUserRepository) Delete(ctx context.Context, id string) error {
	return nil
}

func TestGetRequestOrigin(t *testing.T) {
	tests := []struct {
		name     string
		req      *http.Request
		expected string
	}{
		{
			name:     "Nil request",
			req:      nil,
			expected: "",
		},
		{
			name: "Request with Origin header",
			req: &http.Request{
				Header: http.Header{
					"Origin": []string{"https://websage.demandtech.org"},
				},
			},
			expected: "https://websage.demandtech.org",
		},
		{
			name: "Request with Referer header",
			req: &http.Request{
				Header: http.Header{
					"Referer": []string{"https://websage.demandtech.org/dashboard/users"},
				},
			},
			expected: "https://websage.demandtech.org",
		},
		{
			name: "Request with both (Origin takes precedence)",
			req: &http.Request{
				Header: http.Header{
					"Origin":  []string{"https://origin.com"},
					"Referer": []string{"https://referer.com/abc"},
				},
			},
			expected: "https://origin.com",
		},
		{
			name: "Request with X-Frontend-Origin header",
			req: &http.Request{
				Header: http.Header{
					"X-Frontend-Origin": []string{"https://frontend.demandtech.org"},
				},
			},
			expected: "https://frontend.demandtech.org",
		},
		{
			name: "Request with X-Frontend-Origin, Origin, and Referer (X-Frontend-Origin takes precedence)",
			req: &http.Request{
				Header: http.Header{
					"X-Frontend-Origin": []string{"https://frontend.demandtech.org"},
					"Origin":            []string{"https://origin.com"},
					"Referer":           []string{"https://referer.com/abc"},
				},
			},
			expected: "https://frontend.demandtech.org",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			actual := utils.GetRequestOrigin(tt.req)
			if actual != tt.expected {
				t.Errorf("expected GetRequestOrigin to return %q, got %q", tt.expected, actual)
			}
		})
	}
}

func TestInviteUser_DynamicOrigin(t *testing.T) {
	repo := &mockUserRepository{}
	settings := &mockSettingsService{
		settings: model.NotificationSettings{
			EmailNotificationsEnabled: false,
		},
	}
	defaultFrontendURL := "http://localhost:3000"

	userService := NewUserService(repo, nil, settings, defaultFrontendURL)

	t.Run("Context contains origin", func(t *testing.T) {
		ctx := context.WithValue(context.Background(), "origin", "https://websage.demandtech.org")
		_, link, emailSent, emailError, err := userService.InviteUser(ctx, "test@example.com", "EMPLOYEE")
		if err != nil {
			t.Fatalf("InviteUser failed: %v", err)
		}
		if emailSent || emailError == "" {
			t.Fatal("expected an unconfigured SMTP server to be reported without losing the invite link")
		}

		expectedPrefix := "https://websage.demandtech.org/set-password?token="
		if !urlMatchesPrefix(link, expectedPrefix) {
			t.Errorf("expected link to start with %q, got %q", expectedPrefix, link)
		}
	})

	t.Run("Context does not contain origin (falls back to default)", func(t *testing.T) {
		ctx := context.Background()
		_, link, _, _, err := userService.InviteUser(ctx, "test@example.com", "EMPLOYEE")
		if err != nil {
			t.Fatalf("InviteUser failed: %v", err)
		}

		expectedPrefix := "http://localhost:3000/set-password?token="
		if !urlMatchesPrefix(link, expectedPrefix) {
			t.Errorf("expected link to start with %q, got %q", expectedPrefix, link)
		}
	})
}

func urlMatchesPrefix(u string, prefix string) bool {
	parsedURL, err := url.Parse(u)
	if err != nil {
		return false
	}
	parsedPrefix, err := url.Parse(prefix)
	if err != nil {
		return false
	}
	return parsedURL.Scheme == parsedPrefix.Scheme &&
		parsedURL.Host == parsedPrefix.Host &&
		parsedURL.Path == parsedPrefix.Path
}
