package controller

import (
	"net/http"
	"strconv"

	"websage/backend/internal/model"
	"websage/backend/internal/service"

	"github.com/gin-gonic/gin"
)

type NotificationController interface {
	GetSettings(c *gin.Context)
	UpdateSettings(c *gin.Context)
	SendTestEmail(c *gin.Context)
	ListRecipients(c *gin.Context)
	AddRecipient(c *gin.Context)
	DeleteRecipient(c *gin.Context)
	GetHistory(c *gin.Context)
}

type notificationController struct {
	service service.NotificationService
}

func NewNotificationController(service service.NotificationService) NotificationController {
	return &notificationController{service: service}
}

func (ctrl *notificationController) GetSettings(c *gin.Context) {
	settings, err := ctrl.service.GetNotificationSettings(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{Error: err.Error()})
		return
	}
	c.JSON(http.StatusOK, settings)
}

func (ctrl *notificationController) UpdateSettings(c *gin.Context) {
	var settings model.NotificationSettings
	if err := c.ShouldBindJSON(&settings); err != nil {
		c.JSON(http.StatusBadRequest, model.ErrorResponse{Error: err.Error()})
		return
	}

	updated, err := ctrl.service.UpdateNotificationSettings(c.Request.Context(), settings)
	if err != nil {
		if service.IsClientError(err) {
			c.JSON(http.StatusBadRequest, model.ErrorResponse{Error: err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{Error: err.Error()})
		return
	}
	c.JSON(http.StatusOK, updated)
}

type testEmailRequest struct {
	Settings model.NotificationSettings `json:"settings" binding:"required"`
	Email    string                     `json:"email" binding:"required"`
}

func (ctrl *notificationController) SendTestEmail(c *gin.Context) {
	var req testEmailRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.ErrorResponse{Error: err.Error()})
		return
	}

	err := ctrl.service.SendTestEmail(c.Request.Context(), req.Settings, req.Email)
	if err != nil {
		if service.IsClientError(err) {
			c.JSON(http.StatusBadRequest, model.ErrorResponse{Error: err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{Error: err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Test email sent successfully"})
}

func (ctrl *notificationController) ListRecipients(c *gin.Context) {
	list, err := ctrl.service.ListRecipients(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{Error: err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

type addRecipientRequest struct {
	Email string `json:"email" binding:"required"`
}

func (ctrl *notificationController) AddRecipient(c *gin.Context) {
	var req addRecipientRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.ErrorResponse{Error: err.Error()})
		return
	}

	recipient, err := ctrl.service.AddRecipient(c.Request.Context(), req.Email)
	if err != nil {
		if service.IsClientError(err) {
			c.JSON(http.StatusBadRequest, model.ErrorResponse{Error: err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{Error: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, recipient)
}

func (ctrl *notificationController) DeleteRecipient(c *gin.Context) {
	id := c.Param("id")
	err := ctrl.service.DeleteRecipient(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{Error: err.Error()})
		return
	}
	c.JSON(http.StatusNoContent, nil)
}

func (ctrl *notificationController) GetHistory(c *gin.Context) {
	limitStr := c.DefaultQuery("limit", "50")
	limit, err := strconv.Atoi(limitStr)
	if err != nil {
		limit = 50
	}

	history, err := ctrl.service.GetHistory(c.Request.Context(), limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{Error: err.Error()})
		return
	}
	c.JSON(http.StatusOK, history)
}
