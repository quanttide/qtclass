// Package handler 提供 qtclass-provider 的 HTTP 处理器：内容下发、账号资料与报名/支付代理。
package handler

import (
	"log"
	"net/http"

	"github.com/quanttide/qtclass-provider/internal/content"
	"github.com/quanttide/quanttide-core-toolkit/packages/go/pkg/httpx"
)

// ContentHandler 下发内容数据：字节来自 content.Source（OSS 或本地目录），
// 自己不存数据、不读文件。读不到回 503，不猜字段、不给半份载荷。
type ContentHandler struct {
	src content.Source
}

func NewContentHandler(src content.Source) *ContentHandler {
	return &ContentHandler{src: src}
}

// List GET /courses：课程目录契约（{"courses":[...]}，Studio 与 Lite 共用一份课程投影）。
func (h *ContentHandler) List(w http.ResponseWriter, _ *http.Request) {
	h.serve(w, h.src.Courses)
}

// Levels GET /levels：学年字典（课程云学年字典的投影，按 sortOrder 升序）。
func (h *ContentHandler) Levels(w http.ResponseWriter, _ *http.Request) {
	h.serve(w, h.src.Levels)
}

// Examples GET /examples：已上架课程的示例展示投影。
func (h *ContentHandler) Examples(w http.ResponseWriter, _ *http.Request) {
	h.serve(w, h.src.Examples)
}

// Lessons GET /lessons：已上架课程的已发布课时（含课程云课时内容、场景与验收标准）。
func (h *ContentHandler) Lessons(w http.ResponseWriter, _ *http.Request) {
	h.serve(w, h.src.Lessons)
}

// Classes GET /classes：班级载荷（招生状态、限额、报名窗口与入口）。
func (h *ContentHandler) Classes(w http.ResponseWriter, _ *http.Request) {
	h.serve(w, h.src.Classes)
}

func (h *ContentHandler) serve(w http.ResponseWriter, load func() ([]byte, error)) {
	body, err := load()
	if err != nil {
		log.Printf("handler: %v", err)
		httpx.WriteRaw(w, http.StatusServiceUnavailable, "application/json; charset=utf-8", []byte(`{"error":"content unavailable"}`))
		return
	}
	httpx.WriteRaw(w, http.StatusOK, "application/json; charset=utf-8", body)
}
