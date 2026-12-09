package main

import (
	"log"
	"net/http"

	"github.com/quanttide/qtclass-provider/internal/config"
	"github.com/quanttide/qtclass-provider/internal/content"
	"github.com/quanttide/qtclass-provider/internal/handler"
	"github.com/quanttide/qtclass-provider/internal/middleware"
	"github.com/quanttide/qtclass-provider/internal/store"
	"github.com/quanttide/quanttide-auth-toolkit/packages/go/pkg/identity"
)

func main() {
	cfg := config.Load()
	mux, err := buildRouter(cfg)
	if err != nil {
		log.Fatalf("router: %v", err)
	}
	log.Printf("qtclass-provider starting on %s (auth=%s)", cfg.Addr, cfg.AuthBase())
	if err := http.ListenAndServe(cfg.Addr, middleware.WithCORS(mux)); err != nil {
		log.Fatalf("server error: %v", err)
	}
}

// buildRouter 组装路由。内容数据仓内自持（go:embed 原样下发），
// 身份校验转发 qtcloud-auth；不依赖课程云 / 学习云。
// 唯一的写入面是报名记录，驱动由 QTCLASS_STORE_DRIVER 决定（file / oss）。
func buildRouter(cfg *config.Config) (*http.ServeMux, error) {
	st, err := store.New(store.Config{Driver: cfg.StoreDriver, Path: cfg.StorePath})
	if err != nil {
		return nil, err
	}

	contentHandler := handler.NewContentHandler(content.CoursesJSON(), content.CohortsJSON(), content.ContentJSON())
	auth := identity.New(cfg.AuthBase())
	meHandler := handler.NewMeHandler(auth)
	enrollHandler := handler.NewEnrollmentHandler(auth, st, content.CohortStatus)

	mux := http.NewServeMux()

	// 内容（仓内自持，与 studio / lite 同源）
	mux.HandleFunc("GET /courses", contentHandler.List)
	mux.HandleFunc("GET /cohorts", contentHandler.Cohorts)
	mux.HandleFunc("GET /content", contentHandler.Content)

	// 身份（唯一上游：qtcloud-auth）
	mux.HandleFunc("GET /me", meHandler.ServeHTTP)

	// 报名（登录后写一条记录；身份以身份云为准）
	// 后台读全量报名需管理员角色（身份云 role=admin）
	mux.HandleFunc("POST /enroll", enrollHandler.Enroll)
	mux.HandleFunc("GET /enrollments", enrollHandler.List)
	mux.HandleFunc("GET /admin/enrollments", enrollHandler.AdminList)

	// Health
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok\n"))
	})

	return mux, nil
}
