package main

import (
	"log"
	"net/http"

	"github.com/quanttide/qtclass-provider/internal/config"
	"github.com/quanttide/qtclass-provider/internal/content"
	"github.com/quanttide/qtclass-provider/internal/handler"
	"github.com/quanttide/qtclass-provider/internal/middleware"
)

func main() {
	cfg := config.Load()
	mux := buildRouter(cfg)
	log.Printf("qtclass-provider starting on %s (auth=%s)", cfg.Addr, cfg.AuthBase())
	if err := http.ListenAndServe(cfg.Addr, middleware.WithCORS(mux)); err != nil {
		log.Fatalf("server error: %v", err)
	}
}

// buildRouter 组装路由。内容数据仓内自持（go:embed 原样下发），
// 身份校验转发 qtcloud-auth；不依赖课程云 / 学习云，无独立存储。
func buildRouter(cfg *config.Config) *http.ServeMux {
	contentHandler := handler.NewContentHandler(content.CoursesJSON(), content.CohortsJSON(), content.ContentJSON())
	meHandler := handler.NewMeHandler(&handler.AuthClient{BaseURL: cfg.AuthBase()})

	mux := http.NewServeMux()

	// 内容（仓内自持，与 studio / lite 同源）
	mux.HandleFunc("GET /courses", contentHandler.List)
	mux.HandleFunc("GET /cohorts", contentHandler.Cohorts)
	mux.HandleFunc("GET /content", contentHandler.Content)

	// 身份（唯一上游：qtcloud-auth）
	mux.HandleFunc("GET /me", meHandler.ServeHTTP)

	// Health
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok\n"))
	})

	return mux
}
