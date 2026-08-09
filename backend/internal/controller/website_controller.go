package controller

import (
	"errors"
	"net/http"

	"websage/backend/internal/model"
	"websage/backend/internal/service"
	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
)

type WebsiteController struct {
	service service.WebsiteService
}

func NewWebsiteController(service service.WebsiteService) *WebsiteController {
	return &WebsiteController{service: service}
}

func (wc *WebsiteController) Check(c *gin.Context) {
	var request model.CheckRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "URL is required")
		return
	}

	response, err := wc.service.CheckWebsite(c.Request.Context(), request.URL)
	if err != nil {
		switch {
		case errors.Is(err, utils.ErrInvalidURL):
			utils.JSONError(c, http.StatusBadRequest, userFacingError(err))
		case errors.Is(err, service.ErrWebsiteTimeout):
			c.JSON(http.StatusRequestTimeout, response)
		default:
			utils.JSONError(c, http.StatusInternalServerError, "Unexpected error while checking website")
		}
		return
	}

	c.JSON(http.StatusOK, response)
}

func userFacingError(err error) string {
	var invalidURLError utils.InvalidURLError
	if errors.As(err, &invalidURLError) {
		return invalidURLError.Error()
	}

	return "Invalid URL"
}
