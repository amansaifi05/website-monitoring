package controller

import (
	"net/http"

	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

type IncidentController struct{ db *pgxpool.Pool }

func NewIncidentController(db *pgxpool.Pool) *IncidentController { return &IncidentController{db: db} }

type incidentResponse struct {
	ID           string  `json:"id"`
	MonitorID    string  `json:"monitor_id"`
	MonitorName  string  `json:"monitor_name"`
	URL          string  `json:"url"`
	Status       string  `json:"status"`
	StartedAt    string  `json:"started_at"`
	ResolvedAt   *string `json:"resolved_at,omitempty"`
	ErrorMessage string  `json:"error_message,omitempty"`
	AlertSent    bool    `json:"alert_sent"`
}

func (ctrl *IncidentController) List(c *gin.Context) {
	status := c.Query("status")
	rows, err := ctrl.db.Query(c.Request.Context(), `SELECT i.id, i.monitor_id, m.name, m.url, i.status, i.started_at::text, i.resolved_at::text, COALESCE(i.error_message, ''), i.alert_sent FROM incidents i JOIN monitors m ON m.id = i.monitor_id WHERE ($1 = '' OR i.status = $1) ORDER BY i.started_at DESC LIMIT 250`, status)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Unable to list incidents")
		return
	}
	defer rows.Close()
	items := make([]incidentResponse, 0)
	for rows.Next() {
		var item incidentResponse
		if err := rows.Scan(&item.ID, &item.MonitorID, &item.MonitorName, &item.URL, &item.Status, &item.StartedAt, &item.ResolvedAt, &item.ErrorMessage, &item.AlertSent); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Unable to read incidents")
			return
		}
		items = append(items, item)
	}
	c.JSON(http.StatusOK, items)
}
