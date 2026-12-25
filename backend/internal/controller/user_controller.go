package controller

import (
	"context"
	"net/http"

	"websage/backend/internal/model"
	"websage/backend/internal/service"
	"websage/backend/internal/utils"

	"github.com/gin-gonic/gin"
)

type UserController struct {
	userService service.UserService
}

func NewUserController(userService service.UserService) *UserController {
	return &UserController{userService: userService}
}

func (uc *UserController) List(c *gin.Context) {
	users, err := uc.userService.ListUsers(c.Request.Context())
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Could not fetch user list")
		return
	}
	c.JSON(http.StatusOK, users)
}

func (uc *UserController) Invite(c *gin.Context) {
	var req model.InviteUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	origin := utils.GetSecureRequestOrigin(c.Request)
	ctx := context.WithValue(c.Request.Context(), "origin", origin)

	u, inviteLink, emailSent, emailError, err := uc.userService.InviteUser(ctx, req.Email, req.Role)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"user":        u,
		"invite_link": inviteLink,
		"email_sent":  emailSent,
		"email_error": emailError,
	})
}

func (uc *UserController) Delete(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		utils.JSONError(c, http.StatusBadRequest, "User ID is required")
		return
	}

	currentUserID, exists := c.Get("userID")
	if exists && currentUserID.(string) == id {
		utils.JSONError(c, http.StatusBadRequest, "You cannot delete your own account")
		return
	}

	err := uc.userService.DeleteUser(c.Request.Context(), id)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Could not delete user")
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "User deleted successfully"})
}
