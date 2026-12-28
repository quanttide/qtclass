// Package handler 的 portfolio.go 提供 qtclass 面向课堂与跨服务的学员作品稳定契约：
// GET /portfolios 与 GET /learners/{learnerSlug}/portfolios/{workSlug}。
// 数据经 internal/learn 集成学习云（防腐层），对外不暴露上游域名/内部字段细节。
package handler

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/quanttide/qtclass-provider/internal/learn"
	"github.com/quanttide/quanttide-core-toolkit/packages/go/pkg/httpx"
)

const (
	defaultPortfolioListLimit = 100
	maxPortfolioListLimit     = 500
)

// portfolioView 是 qtclass 对外冻结的作品契约：与内部 learn.Portfolio 解耦，
// 刻意不含 Note（内部备注）等字段，避免上游 /artifacts 全量投影泄漏到稳定接口。
type portfolioView struct {
	ID          string `json:"id"`
	LearnerID   string `json:"learner_id"`
	LearnerSlug string `json:"learner_slug,omitempty"`
	LearnerName string `json:"learner_name,omitempty"`
	ClassID     string `json:"class_id"`
	ClassName   string `json:"class_name,omitempty"`
	Title       string `json:"title"`
	State       string `json:"state"`
	URL         string `json:"url"`
	Slug        string `json:"slug,omitempty"`
	HostedURL   string `json:"hosted_url,omitempty"`
	ContentKind string `json:"content_kind,omitempty"`
	EntryPath   string `json:"entry_path,omitempty"`
	LinkStatus  string `json:"link_status,omitempty"`
}

func toPortfolioView(p learn.Portfolio) portfolioView {
	return portfolioView{
		ID:          p.ID,
		LearnerID:   p.LearnerID,
		LearnerSlug: p.LearnerSlug,
		LearnerName: p.LearnerName,
		ClassID:     p.ClassID,
		ClassName:   p.ClassName,
		Title:       p.Title,
		State:       p.State,
		URL:         p.URL,
		Slug:        p.Slug,
		HostedURL:   p.HostedURL,
		ContentKind: p.ContentKind,
		EntryPath:   p.EntryPath,
		LinkStatus:  p.LinkStatus,
	}
}

func toPortfolioViews(rows []learn.Portfolio) []portfolioView {
	out := make([]portfolioView, 0, len(rows))
	for _, p := range rows {
		out = append(out, toPortfolioView(p))
	}
	return out
}

// PortfolioHandler 聚合学习云作品读面。
type PortfolioHandler struct {
	Learn *learn.Client
}

// NewPortfolioHandler 创建作品 handler。
func NewPortfolioHandler(learnClient *learn.Client) *PortfolioHandler {
	return &PortfolioHandler{Learn: learnClient}
}

// List GET /portfolios：公开只读作品集，支持 class_id / learner_slug / limit。
func (h *PortfolioHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	limit := defaultPortfolioListLimit
	if raw := q.Get("limit"); raw != "" {
		n, err := strconv.Atoi(raw)
		if err != nil || n <= 0 {
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid limit"})
			return
		}
		if n > maxPortfolioListLimit {
			n = maxPortfolioListLimit
		}
		limit = n
	}

	rows, err := h.Learn.QueryPortfolios(r.Context(), learn.PortfolioQuery{
		ClassID:     q.Get("class_id"),
		LearnerSlug: q.Get("learner_slug"),
		Limit:       limit,
	})
	if err != nil {
		writePortfolioReadError(w, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, toPortfolioViews(rows))
}

// Get GET /learners/{learnerSlug}/portfolios/{workSlug}：单件作品档案。
func (h *PortfolioHandler) Get(w http.ResponseWriter, r *http.Request) {
	learnerSlug := r.PathValue("learnerSlug")
	workSlug := r.PathValue("workSlug")
	row, err := h.Learn.GetPortfolio(r.Context(), learnerSlug, workSlug)
	if err != nil {
		writePortfolioReadError(w, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, toPortfolioView(row))
}

// writePortfolioReadError 把学习云错误映射为 qtclass 稳定错误码（扁平 {"error": code}），
// 不回传上游 URL/token/内网细节。
func writePortfolioReadError(w http.ResponseWriter, err error) {
	var apiErr *learn.APIError
	if errors.As(err, &apiErr) {
		switch apiErr.StatusCode {
		case http.StatusNotFound:
			httpx.WriteJSON(w, http.StatusNotFound, map[string]string{"error": "portfolio not found"})
			return
		case http.StatusBadRequest:
			httpx.WriteJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request"})
			return
		default:
			httpx.WriteJSON(w, http.StatusBadGateway, map[string]string{"error": "learn unavailable"})
			return
		}
	}
	httpx.WriteJSON(w, http.StatusBadGateway, map[string]string{"error": "learn unavailable"})
}
