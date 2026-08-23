package controller

import (
	"context"
	"errors"
	"net/http"
	"strconv"

	"websage/backend/internal/model"
	"websage/backend/internal/service"
	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
)

type MonitorController struct {
	monitors service.MonitorService
}

func NewMonitorController(monitors service.MonitorService) *MonitorController {
	return &MonitorController{monitors: monitors}
}

func (mc *MonitorController) Create(c *gin.Context) {
	var request model.MonitorRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid monitor payload")
		return
	}

	monitor, err := mc.monitors.Create(c.Request.Context(), request)
	if err != nil {
		writeMonitorError(c, err)
		return
	}

	c.JSON(http.StatusCreated, monitor)
}

func (mc *MonitorController) List(c *gin.Context) {
	monitors, err := mc.monitors.List(c.Request.Context())
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Unable to list monitors")
		return
	}
	c.JSON(http.StatusOK, monitors)
}

func (mc *MonitorController) GetByID(c *gin.Context) {
	monitor, err := mc.monitors.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		writeMonitorError(c, err)
		return
	}
	c.JSON(http.StatusOK, monitor)
}

func (mc *MonitorController) Update(c *gin.Context) {
	var request model.MonitorRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid monitor payload")
		return
	}

	monitor, err := mc.monitors.Update(c.Request.Context(), c.Param("id"), request)
	if err != nil {
		writeMonitorError(c, err)
		return
	}
	c.JSON(http.StatusOK, monitor)
}

func (mc *MonitorController) Delete(c *gin.Context) {
	if err := mc.monitors.Delete(c.Request.Context(), c.Param("id")); err != nil {
		writeMonitorError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (mc *MonitorController) Stats(c *gin.Context) {
	stats, err := mc.monitors.Stats(c.Request.Context())
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Unable to load dashboard statistics")
		return
	}
	c.JSON(http.StatusOK, stats)
}

func (mc *MonitorController) Activity(c *gin.Context) {
	page := 1
	if raw := c.Query("page"); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed >= 1 {
			page = parsed
		}
	}

	perPage := 100
	if raw := c.Query("per_page"); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed >= 1 {
			perPage = parsed
		}
	} else if raw := c.Query("limit"); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed >= 1 {
			perPage = parsed
		}
	}

	ctx := c.Request.Context()
	if date := c.Query("date"); date != "" {
		ctx = context.WithValue(ctx, "activity_date", date)
	}
	if monitorID := c.Query("monitor_id"); monitorID != "" {
		ctx = context.WithValue(ctx, "activity_monitor_id", monitorID)
	}
	if status := c.Query("status"); status != "" {
		ctx = context.WithValue(ctx, "activity_status", status)
	}
	if search := c.Query("search"); search != "" {
		ctx = context.WithValue(ctx, "activity_search", search)
	}

	activity, err := mc.monitors.Activity(ctx, page, perPage)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Unable to load recent activity")
		return
	}
	c.JSON(http.StatusOK, activity)
}

func writeMonitorError(c *gin.Context, err error) {
	switch {
	case service.IsClientError(err):
		utils.JSONError(c, http.StatusBadRequest, clientErrorMessage(err))
	case errors.Is(err, model.ErrNotFound):
		utils.JSONError(c, http.StatusNotFound, "Monitor not found")
	case errors.Is(err, model.ErrConflict):
		utils.JSONError(c, http.StatusConflict, "A monitor with this URL already exists")
	default:
		utils.JSONError(c, http.StatusInternalServerError, "Unexpected monitor error")
	}
}

func clientErrorMessage(err error) string {
	var invalidURLError utils.InvalidURLError
	if errors.As(err, &invalidURLError) {
		return invalidURLError.Error()
	}

	var fieldError utils.FieldValidationError
	if errors.As(err, &fieldError) {
		return fieldError.Error()
	}

	return "Invalid request"
}
