package controller

import (
	"net/http"

	"websage/backend/internal/model"
	"websage/backend/internal/service"
	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
)

type SettingsController struct {
	settings service.SettingsService
}

func NewSettingsController(settings service.SettingsService) *SettingsController {
	return &SettingsController{settings: settings}
}

func (sc *SettingsController) Get(c *gin.Context) {
	settings, err := sc.settings.Get(c.Request.Context())
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Unable to load settings")
		return
	}
	c.JSON(http.StatusOK, settings)
}

func (sc *SettingsController) Update(c *gin.Context) {
	var request model.SettingsRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid settings payload")
		return
	}

	settings, err := sc.settings.Update(c.Request.Context(), request)
	if err != nil {
		if service.IsClientError(err) {
			utils.JSONError(c, http.StatusBadRequest, err.Error())
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Unable to update settings")
		return
	}
	c.JSON(http.StatusOK, settings)
}
