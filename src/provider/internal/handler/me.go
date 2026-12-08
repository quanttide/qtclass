package handler

import (
	"io"
	"log"
	"net/http"
	"strings"
)

// AuthClient 转发身份校验到 qtcloud-auth（本服务唯一上游依赖）。
// Client 可替换（测试注入），缺省用 http.DefaultClient。
type AuthClient struct {
	BaseURL string
	Client  *http.Client
}

// MeHandler GET /me：携带 Bearer token 时转发身份云 /userinfo，原样透传状态与响应体。
// 无凭据直接 401——身份判定不本地化，一律以身份云为准。
type MeHandler struct {
	Auth *AuthClient
}

func NewMeHandler(auth *AuthClient) *MeHandler { return &MeHandler{Auth: auth} }

func (h *MeHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	auth := r.Header.Get("Authorization")
	if auth == "" || !strings.HasPrefix(strings.ToLower(auth), "bearer ") {
		http.Error(w, `{"error":"authorization required"}`, http.StatusUnauthorized)
		return
	}

	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, h.Auth.BaseURL+"/userinfo", nil)
	if err != nil {
		http.Error(w, `{"error":"bad upstream request"}`, http.StatusInternalServerError)
		return
	}
	req.Header.Set("Authorization", auth)

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		log.Printf("userinfo upstream error: %v", err)
		http.Error(w, `{"error":"upstream unavailable"}`, http.StatusBadGateway)
		return
	}
	defer resp.Body.Close() //nolint:errcheck

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		http.Error(w, `{"error":"upstream read failed"}`, http.StatusBadGateway)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(resp.StatusCode)
	_, _ = w.Write(body)
}
