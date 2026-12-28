package handler

import (
	"io"
	"net/http"

	"github.com/quanttide/qtclass-provider/internal/learn"
	"github.com/quanttide/quanttide-core-toolkit/packages/go/pkg/httpx"
)

// hopByHopHeaders 是逐跳头，不能从上游响应复制到 qtclass 响应。
var hopByHopHeaders = map[string]bool{
	"Connection":          true,
	"Keep-Alive":          true,
	"Proxy-Authenticate":  true,
	"Proxy-Authorization": true,
	"Te":                  true,
	"Trailer":             true,
	"Transfer-Encoding":   true,
	"Upgrade":             true,
}

// Content GET /learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}：
// 经 learn client 流式透传学习云/Gitea 作品内容，qtclass 不缓冲整文件、不持 Gitea 凭据。
func (h *PortfolioHandler) Content(w http.ResponseWriter, r *http.Request) {
	learnerSlug := r.PathValue("learnerSlug")
	workSlug := r.PathValue("workSlug")
	relPath := r.PathValue("path")
	contentPath := learn.ContentPath(learnerSlug, workSlug, relPath)

	body, header, status, err := h.Learn.OpenContent(r.Context(), contentPath)
	if err != nil {
		// OpenContent 仅在构造请求或传输层失败时返回 error（此时尚无上游响应）。
		httpx.WriteJSON(w, http.StatusBadGateway, map[string]string{"error": "content unavailable"})
		return
	}
	defer body.Close()

	// 透传上游响应头（含 Content-Type/Cache-Control/ETag/Last-Modified/Content-Range 等），
	// 跳过逐跳头；Content-Disposition 先删除上游值（FC 默认域名可能给 attachment），
	// 再由 qtclass 统一覆盖为 inline，避免出现两个/残留 attachment 头。
	dst := w.Header()
	for key, values := range header {
		canonical := http.CanonicalHeaderKey(key)
		if hopByHopHeaders[canonical] || canonical == "Content-Disposition" {
			continue
		}
		for _, v := range values {
			dst.Add(key, v)
		}
	}
	dst.Set("Content-Disposition", "inline")
	dst.Set("X-Content-Type-Options", "nosniff")

	w.WriteHeader(status)
	_, _ = io.Copy(w, body)
}
