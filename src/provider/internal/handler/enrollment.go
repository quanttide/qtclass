package handler

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/quanttide/qtclass-provider/internal/store"
)

// CohortLookup 按班级 id 取招生状态：报名守卫只认仓内班级表的既有记录，
// 不认客户端传来的课程名 / 状态。
type CohortLookup func(id string) (status string, ok bool)

// EnrollmentHandler 班级报名：身份以 qtcloud-auth 为准，记录落仓内存储。
//
// 两个端点：
//   - POST /enroll     {"cohortId":"..."} → 记一条报名（幂等）
//   - GET  /enrollments              → 当前登录人的报名列表
type EnrollmentHandler struct {
	Auth    *AuthClient
	Store   *store.Store
	Cohorts CohortLookup
}

func NewEnrollmentHandler(auth *AuthClient, st *store.Store, cohorts CohortLookup) *EnrollmentHandler {
	return &EnrollmentHandler{Auth: auth, Store: st, Cohorts: cohorts}
}

type enrollRequest struct {
	CohortID string `json:"cohortId"`
}

type enrollResponse struct {
	Enrollment store.Enrollment `json:"enrollment"`
	// Created=false 表示之前就报过名，本次只是把既有记录再返回一次
	Created bool `json:"created"`
}

type listResponse struct {
	Enrollments []store.Enrollment `json:"enrollments"`
}

type adminListResponse struct {
	Enrollments []store.Enrollment `json:"enrollments"`
	// Counts 各班报名数（班级 id → 条数），不受 cohortId 过滤影响——后台要看的是全班量
	Counts map[string]int `json:"counts"`
}

// Enroll POST /enroll：登录后报名一个班。
func (h *EnrollmentHandler) Enroll(w http.ResponseWriter, r *http.Request) {
	user, ok := h.authenticate(w, r)
	if !ok {
		return
	}

	var req enrollRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid body"})
		return
	}
	if req.CohortID == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "cohortId required"})
		return
	}

	status, ok := h.Cohorts(req.CohortID)
	if !ok {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "cohort not found"})
		return
	}
	// 只有招生中的班能报；已开班 / 已结课一律拒绝，并把实际状态回给客户端说明原因
	if status != "recruiting" {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "cohort not open for enrollment", "status": status})
		return
	}

	row, created, err := h.Store.Enroll(store.Enrollment{
		Subject:  user.Sub,
		Username: user.Username,
		CohortID: req.CohortID,
	})
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "enrollment not saved"})
		return
	}

	status2 := http.StatusOK
	if created {
		status2 = http.StatusCreated
	}
	writeJSON(w, status2, enrollResponse{Enrollment: row, Created: created})
}

// AdminList GET /admin/enrollments：后台看报名。需身份云 role=admin，普通登录账号 403。
// 可选 ?cohortId= 过滤；同时回各班报名数，后台一眼看量。
func (h *EnrollmentHandler) AdminList(w http.ResponseWriter, r *http.Request) {
	user, ok := h.authenticate(w, r)
	if !ok {
		return
	}
	// 管理员判定只看身份云给的角色，本服务不维护管理员名单
	if !user.IsAdmin() {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "admin required"})
		return
	}

	rows := h.Store.All(r.URL.Query().Get("cohortId"))
	if rows == nil {
		rows = []store.Enrollment{}
	}
	writeJSON(w, http.StatusOK, adminListResponse{
		Enrollments: rows,
		Counts:      h.Store.Counts(),
	})
}

// List GET /enrollments：当前登录人的报名列表（判断「已报名」用）。
func (h *EnrollmentHandler) List(w http.ResponseWriter, r *http.Request) {
	user, ok := h.authenticate(w, r)
	if !ok {
		return
	}
	rows := h.Store.BySubject(user.Sub)
	if rows == nil {
		rows = []store.Enrollment{}
	}
	writeJSON(w, http.StatusOK, listResponse{Enrollments: rows})
}

// authenticate 取凭据并向身份云核对；失败时已写好响应体。
func (h *EnrollmentHandler) authenticate(w http.ResponseWriter, r *http.Request) (User, bool) {
	user, err := h.Auth.UserInfo(r.Context(), r.Header.Get("Authorization"))
	switch {
	case err == nil:
		return user, true
	case errors.Is(err, ErrUnauthorized):
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "authorization required"})
	default:
		writeJSON(w, http.StatusBadGateway, map[string]string{"error": "auth upstream unavailable"})
	}
	return User{}, false
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}
