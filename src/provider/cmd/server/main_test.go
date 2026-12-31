package main

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"

	"github.com/quanttide/qtclass-provider/internal/auth/authtest"
	"github.com/quanttide/qtclass-provider/internal/config"
)

// startMockUpstream 起一个身份云 + 学习云 mock：/userinfo 透传 Authorization 判定，
// 与生产部署形态（api.quanttide.com/qtcloud-auth）一致；/qtcloud-learn/classes
// 回放合成夹具（学习云班级导出）。
func startMockUpstream(t *testing.T) *httptest.Server {
	t.Helper()
	mux := http.NewServeMux()
	mux.HandleFunc("GET /qtcloud-auth/userinfo", func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") == "" {
			w.WriteHeader(http.StatusUnauthorized)
			_, _ = w.Write([]byte(`{"error":"unauthorized"}`))
			return
		}
		_, _ = w.Write([]byte(`{"sub":"sub-1","username":"zhangsan","nickname":"张三"}`))
	})
	classesPath := filepath.Join("..", "..", "..", "..", "tests", "fixtures", "sample-content", "learn", "classes.json")
	mux.HandleFunc("GET /qtcloud-learn/classes", func(w http.ResponseWriter, _ *http.Request) {
		raw, err := os.ReadFile(classesPath)
		if err != nil {
			http.Error(w, "classes fixture missing", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write(raw)
	})
	// 学员作品集成契约的服务级回读夹具。
	mux.HandleFunc("GET /qtcloud-learn/portfolios", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`[{"id":"a1","learner_id":"learner-01","learner_slug":"lijiehan","learner_name":"李婕菡","class_id":"ai-programming-1","class_name":"AI编程班","title":"连连看","state":"已完成","slug":"lianliankan-onet","content_kind":"html"}]`))
	})
	mux.HandleFunc("GET /qtcloud-learn/learners/{learnerSlug}/portfolios/{workSlug}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"id":"a1","learner_slug":` + strconv.Quote(r.PathValue("learnerSlug")) + `,"learner_name":"李婕菡","class_id":"ai-programming-1","title":"连连看","slug":` + strconv.Quote(r.PathValue("workSlug")) + `}`))
	})
	mux.HandleFunc("GET /qtcloud-learn/learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write([]byte("CONTENT:" + r.PathValue("path")))
	})
	srv := httptest.NewServer(mux)
	t.Cleanup(srv.Close)
	return srv
}

// newTestServer 起服务并返回可用的 Bearer 令牌（测试密钥本地签发，公钥配进服务）。
func newTestServer(t *testing.T) (*httptest.Server, string) {
	t.Helper()
	up := startMockUpstream(t)
	key, err := authtest.Generate()
	if err != nil {
		t.Fatalf("generate auth key: %v", err)
	}
	token, err := key.Sign(map[string]any{"sub": "sub-1", "username": "zhangsan"})
	if err != nil {
		t.Fatalf("sign token: %v", err)
	}
	cfg := &config.Config{
		Addr:       ":0",
		APIBaseURL: up.URL,
		// 内容走合成夹具目录（不引用线上内容快照）
		ContentDir:    filepath.Join("..", "..", "..", "..", "tests", "fixtures", "sample-content"),
		AuthPublicKey: key.PublicPEM,
	}
	app, err := buildRouter(cfg)
	if err != nil {
		t.Fatalf("buildRouter: %v", err)
	}
	srv := httptest.NewServer(app.Handler())
	t.Cleanup(srv.Close)
	return srv, token
}

func TestCourses(t *testing.T) {
	srv, _ := newTestServer(t)
	resp, err := http.Get(srv.URL + "/courses")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d", resp.StatusCode)
	}
	body, _ := io.ReadAll(resp.Body)
	if !strings.Contains(string(body), `"sample-studio-course"`) {
		t.Fatalf("courses body missing course id: %.200s", body)
	}
	if ct := resp.Header.Get("Content-Type"); !strings.Contains(ct, "application/json") {
		t.Fatalf("content-type = %s", ct)
	}
}

func TestClasses(t *testing.T) {
	srv, _ := newTestServer(t)
	resp, err := http.Get(srv.URL + "/classes")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close() //nolint:errcheck
	body, _ := io.ReadAll(resp.Body)
	for _, id := range []string{"demo-programming-1", "demo-intern-1"} {
		if !strings.Contains(string(body), `"`+id+`"`) {
			t.Fatalf("classes body missing %s", id)
		}
	}
}

func TestTasksOffline(t *testing.T) {
	srv, _ := newTestServer(t)
	resp, err := http.Get(srv.URL + "/tasks")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", resp.StatusCode)
	}
}

func TestContentEndpoints(t *testing.T) {
	srv, _ := newTestServer(t)
	get := func(path string) []byte {
		t.Helper()
		resp, err := http.Get(srv.URL + path)
		if err != nil {
			t.Fatal(err)
		}
		defer resp.Body.Close() //nolint:errcheck
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("%s status = %d", path, resp.StatusCode)
		}
		body, err := io.ReadAll(resp.Body)
		if err != nil {
			t.Fatal(err)
		}
		return body
	}

	var levels []json.RawMessage
	if err := json.Unmarshal(get("/levels"), &levels); err != nil {
		t.Fatalf("levels is not valid JSON: %v", err)
	}
	if len(levels) == 0 {
		t.Fatal("levels is empty")
	}

	var courses struct {
		Courses []json.RawMessage `json:"courses"`
	}
	coursesBody := get("/courses")
	if err := json.Unmarshal(coursesBody, &courses); err != nil {
		t.Fatalf("courses is not valid JSON: %v", err)
	}
	if len(courses.Courses) == 0 {
		t.Fatal("courses is empty")
	}
	// 学年模型：课程只留一个 level（学年），track / difficulty 退场
	for _, gone := range []string{`"track":`, `"difficulty":`} {
		if strings.Contains(string(coursesBody), gone) {
			t.Fatalf("courses 载荷不应再含 %s", gone)
		}
	}
	for _, gone := range []string{`"tasks":`, `"taskProgress":`} {
		if strings.Contains(string(coursesBody), gone) {
			t.Fatalf("courses 载荷不应再含 %s", gone)
		}
	}
	if strings.Contains(string(coursesBody), "demo-hidden") {
		t.Fatal("online=false 课程不应下发到课程目录")
	}
	for _, want := range []string{`"slug":`, `"level":`, `"audience":`, `"description":`, `"modules":[`} {
		if !strings.Contains(string(coursesBody), want) {
			t.Fatalf("/courses 缺 Lite 课程字段 %s", want)
		}
	}

	var classes []json.RawMessage
	if err := json.Unmarshal(get("/classes"), &classes); err != nil {
		t.Fatalf("classes is not valid JSON: %v", err)
	}
	if len(classes) == 0 {
		t.Fatal("classes is empty")
	}

	var examples []json.RawMessage
	if err := json.Unmarshal(get("/examples"), &examples); err != nil {
		t.Fatalf("examples is not valid JSON: %v", err)
	}
	if len(examples) == 0 {
		t.Fatal("examples is empty")
	}

	lessonsBody := get("/lessons")
	var lessons []json.RawMessage
	if err := json.Unmarshal(lessonsBody, &lessons); err != nil {
		t.Fatalf("lessons is not valid JSON: %v", err)
	}
	// 课堂货架：只有 online 课程 + published 课时下发（draft 不出现）
	if len(lessons) != 15 {
		t.Fatalf("lessons = %d, want 15", len(lessons))
	}
	if strings.Contains(string(lessonsBody), "office-99-draft") {
		t.Fatal("draft 课时不应下发到课堂载荷")
	}
	if !strings.Contains(string(lessonsBody), `"sourceLessonId":"create-01-one"`) ||
		!strings.Contains(string(lessonsBody), `"scenes":[`) ||
		!strings.Contains(string(lessonsBody), `"criteria":[`) {
		t.Fatal("课时载荷缺课程云内容（content / scenes / criteria）")
	}

	// 聚合接口已拆：/content 不再存在
	resp, err := http.Get(srv.URL + "/content")
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("/content status = %d, want 404", resp.StatusCode)
	}
}

func TestMeRequiresAuthorization(t *testing.T) {
	srv, _ := newTestServer(t)
	resp, err := http.Get(srv.URL + "/me")
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", resp.StatusCode)
	}
}

func TestMeProxiesUserinfo(t *testing.T) {
	srv, token := newTestServer(t)
	req, _ := http.NewRequest(http.MethodGet, srv.URL+"/me", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d", resp.StatusCode)
	}
	body, _ := io.ReadAll(resp.Body)
	if !strings.Contains(string(body), `"zhangsan"`) {
		t.Fatalf("me body = %.200s", body)
	}
}

func TestCORS(t *testing.T) {
	srv, _ := newTestServer(t)
	req, err := http.NewRequest(http.MethodOptions, srv.URL+"/levels", nil)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Origin", "https://demo.example.com")
	req.Header.Set("Access-Control-Request-Method", "GET")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusNoContent {
		t.Fatalf("preflight status = %d", resp.StatusCode)
	}
	if got := resp.Header.Get("Access-Control-Allow-Origin"); got != "https://demo.example.com" {
		t.Fatalf("allow-origin = %q", got)
	}

	get, err := http.Get(srv.URL + "/levels")
	if err != nil {
		t.Fatal(err)
	}
	defer get.Body.Close() //nolint:errcheck
	if get.StatusCode != http.StatusOK {
		t.Fatalf("levels status = %d", get.StatusCode)
	}
}

func TestPayUnavailableWhenNotConfigured(t *testing.T) {
	srv, token := newTestServer(t)
	req, err := http.NewRequest(http.MethodGet, srv.URL+"/wallet", nil)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Authorization", "Bearer "+token)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want 503", resp.StatusCode)
	}
	body, _ := io.ReadAll(resp.Body)
	if !strings.Contains(string(body), `"pay unavailable"`) {
		t.Fatalf("body = %s", body)
	}
}

func TestHealthz(t *testing.T) {
	srv, _ := newTestServer(t)
	resp, err := http.Get(srv.URL + "/healthz")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d", resp.StatusCode)
	}
}

// TestPortfolioIntegrationRoutes 验证 3 条作品稳定路由经 buildRouter 真实注册，
// 并通过 internal/learn 集成层回读 mock 学习云（含内容流式与 inline 头）。
func TestPortfolioIntegrationRoutes(t *testing.T) {
	srv, _ := newTestServer(t)

	// GET /portfolios
	resp, err := http.Get(srv.URL + "/portfolios")
	if err != nil {
		t.Fatal(err)
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("portfolios status = %d body=%s", resp.StatusCode, body)
	}
	if !strings.Contains(string(body), "连连看") || !strings.Contains(string(body), `"learner_slug":"lijiehan"`) {
		t.Fatalf("portfolios body missing integration fields: %s", body)
	}

	// GET 两级档案
	resp, err = http.Get(srv.URL + "/learners/lijiehan/portfolios/lianliankan-onet")
	if err != nil {
		t.Fatal(err)
	}
	body, _ = io.ReadAll(resp.Body)
	resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusOK || !strings.Contains(string(body), "连连看") {
		t.Fatalf("portfolio detail status=%d body=%s", resp.StatusCode, body)
	}

	// GET content 流式
	resp, err = http.Get(srv.URL + "/learners/lijiehan/portfolios/lianliankan-onet/content/index.html")
	if err != nil {
		t.Fatal(err)
	}
	body, _ = io.ReadAll(resp.Body)
	resp.Body.Close() //nolint:errcheck
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("content status = %d", resp.StatusCode)
	}
	if string(body) != "CONTENT:index.html" {
		t.Fatalf("content body = %q", body)
	}
	if cd := resp.Header.Get("Content-Disposition"); cd != "inline" {
		t.Fatalf("content-disposition = %q, want inline", cd)
	}
}
