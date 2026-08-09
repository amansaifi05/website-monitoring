package service

import (
	"context"
	"errors"
	"time"

	"websage/backend/internal/checker"
	"websage/backend/internal/model"
	"websage/backend/internal/utils"
)

var ErrWebsiteTimeout = errors.New("website check timed out")

type WebsiteService interface {
	CheckWebsite(ctx context.Context, rawURL string) (model.CheckResponse, error)
}

type websiteService struct {
	checker checker.WebsiteChecker
}

func NewWebsiteService(checker checker.WebsiteChecker) WebsiteService {
	return &websiteService{checker: checker}
}

func (s *websiteService) CheckWebsite(ctx context.Context, rawURL string) (model.CheckResponse, error) {
	result, err := s.checker.Check(ctx, rawURL)
	if err != nil && !errors.Is(err, checker.ErrTimeout) {
		return model.CheckResponse{}, err
	}

	response := model.CheckResponse{
		Website:      result.Website,
		Status:       result.Status,
		StatusCode:   result.StatusCode,
		ResponseTime: formatDuration(result.ResponseTime),
		CheckedAt:    result.CheckedAt.Format(time.RFC3339),
		Error:        result.Error,
	}

	if errors.Is(err, checker.ErrTimeout) {
		return response, ErrWebsiteTimeout
	}

	return response, nil
}

func formatDuration(duration time.Duration) string {
	if duration <= 0 {
		return "0ms"
	}

	return utils.FormatMilliseconds(duration)
}
