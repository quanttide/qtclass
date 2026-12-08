package handler

import (
	"errors"
	"net/http"

	"github.com/quanttide/quanttide-auth-toolkit/packages/go/pkg/identity"
)

// MeHandler GET /me：返回当前登录人的账号信息。
// 身份判定不本地化，一律以身份云为准（回查 /userinfo，走 toolkit 的 pkg/identity）。
type MeHandler struct {
	Auth *identity.Client
}

func NewMeHandler(auth *identity.Client) *MeHandler { return &MeHandler{Auth: auth} }

func (h *MeHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	user, err := h.Auth.UserInfo(r.Context(), r.Header.Get("Authorization"))
	if err != nil {
		writeAuthError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, user)
}

// writeAuthError 是本服务对外的失败口径：
// 已撤销/已过期给专门错误码（用户该去重建令牌），其余无效凭据给 authorization required，
// 身份云故障一律 502 且不放行。
func writeAuthError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, identity.ErrTokenRevoked):
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "token_revoked"})
	case errors.Is(err, identity.ErrTokenExpired):
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "token_expired"})
	case errors.Is(err, identity.ErrUnauthorized):
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "authorization required"})
	default:
		writeJSON(w, http.StatusBadGateway, map[string]string{"error": "auth upstream unavailable"})
	}
}

// isAdmin 管理员判定只看身份云给的角色，本服务不维护管理员名单。
func isAdmin(user identity.User) bool { return user.Role == "admin" }
