// Package handler 提供 qtclass-provider 的 HTTP 处理器：内容下发与身份转发。
package handler

import (
	"net/http"
)

// ContentHandler 下发仓内自持的内容数据（原样字节，零转写零漂移）。
type ContentHandler struct {
	coursesJSON []byte
	cohortsJSON []byte
}

func NewContentHandler(coursesJSON, cohortsJSON []byte) *ContentHandler {
	return &ContentHandler{coursesJSON: coursesJSON, cohortsJSON: cohortsJSON}
}

// List GET /courses：课程目录契约（{"courses":[...]}，Studio / Lite 共用）。
func (h *ContentHandler) List(w http.ResponseWriter, _ *http.Request) {
	writeJSONBytes(w, http.StatusOK, h.coursesJSON)
}

// Cohorts GET /cohorts：班级载荷（招生状态、限额、报名窗口与入口）。
func (h *ContentHandler) Cohorts(w http.ResponseWriter, _ *http.Request) {
	writeJSONBytes(w, http.StatusOK, h.cohortsJSON)
}

func writeJSONBytes(w http.ResponseWriter, status int, body []byte) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_, _ = w.Write(body)
}
