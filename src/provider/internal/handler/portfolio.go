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
	httpx.WriteJSON(w, http.StatusOK, rows)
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
	httpx.WriteJSON(w, http.StatusOK, row)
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
