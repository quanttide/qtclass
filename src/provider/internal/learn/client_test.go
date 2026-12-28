package learn

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestListClassesCacheAndStaleFallback(t *testing.T) {
	var calls int32
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/classes" {
			http.NotFound(w, r)
			return
		}
		n := atomic.AddInt32(&calls, 1)
		if n > 1 {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		_, _ = w.Write([]byte(`[{"id":"c1","course":"demo","name":"首期","status":"recruiting"}]`))
	}))
	t.Cleanup(up.Close)

	c := New(up.URL)
	rows, err := c.ListClasses(context.Background())
	if err != nil || len(rows) != 1 || rows[0].ID != "c1" {
		t.Fatalf("ListClasses = %+v, err=%v", rows, err)
	}
	if _, err := c.ListClasses(context.Background()); err != nil {
		t.Fatalf("cached ListClasses: %v", err)
	}
	if got := atomic.LoadInt32(&calls); got != 1 {
		t.Fatalf("calls = %d, want 1（60s 缓存）", got)
	}

	// 过期后上游失败：给上一份好的
	c.ttl = 0
	rows, err = c.ListClasses(context.Background())
	if err != nil || len(rows) != 1 || rows[0].ID != "c1" {
		t.Fatalf("stale fallback = %+v, err=%v", rows, err)
	}
	if got := atomic.LoadInt32(&calls); got != 2 {
		t.Fatalf("calls = %d, want 2", got)
	}
}

func TestUpdateClassSendsPatchAndAuth(t *testing.T) {
	var gotMethod, gotPath, gotAuth, gotBody string
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotMethod, gotPath, gotAuth = r.Method, r.URL.Path, r.Header.Get("Authorization")
		raw, _ := io.ReadAll(r.Body)
		gotBody = string(raw)
		_, _ = w.Write([]byte(`{"id":"c1","course":"demo","name":"首期","status":"running","quota":"免费 5 名"}`))
	}))
	t.Cleanup(up.Close)

	c := New(up.URL)
	status := "running"
	quota := "免费 5 名"
	updated, err := c.UpdateClass(context.Background(), "c1", ClassPatch{Status: &status, Quota: &quota}, "Bearer admin")
	if err != nil {
		t.Fatalf("UpdateClass: %v", err)
	}
	if gotMethod != http.MethodPut || gotPath != "/classes/c1" || gotAuth != "Bearer admin" {
		t.Fatalf("request = %s %s auth=%q", gotMethod, gotPath, gotAuth)
	}
	if !strings.Contains(gotBody, `"status":"running"`) || !strings.Contains(gotBody, `"quota":"免费 5 名"`) {
		t.Fatalf("patch body = %s", gotBody)
	}
	if updated.Status != "running" || updated.Quota != "免费 5 名" {
		t.Fatalf("updated = %+v", updated)
	}
}

func TestEnrollAndAdminList(t *testing.T) {
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/classes/c1/enrollments":
			_, _ = w.Write([]byte(`{"enrollment":{"class_id":"c1","learner_id":"lea-1","username":"alice","created_at":"2026-01-01T00:00:00Z"},"created":true}`))
		case r.Method == http.MethodPost && r.URL.Path == "/classes/c2/enrollments":
			w.WriteHeader(http.StatusConflict)
			_, _ = w.Write([]byte(`{"error":"class not open for enrollment","status":"running"}`))
		case r.Method == http.MethodGet && r.URL.Path == "/enrollments":
			if r.URL.Query().Get("class_id") == "c2" {
				_, _ = w.Write([]byte(`{"enrollments":[],"counts":{"c1":2}}`))
				return
			}
			_, _ = w.Write([]byte(`{"enrollments":[{"class_id":"c1","learner_id":"lea-1","username":"alice","created_at":"2026-01-01T00:00:00Z"}],"counts":{"c1":2}}`))
		case r.Method == http.MethodGet && r.URL.Path == "/learners":
			_, _ = w.Write([]byte(`[{"id":"lea-1","user_id":"sub-1"}]`))
		default:
			http.NotFound(w, r)
		}
	}))
	t.Cleanup(up.Close)

	c := New(up.URL)
	row, created, err := c.Enroll(context.Background(), "c1", "Bearer user")
	if err != nil || !created || row.LearnerID != "lea-1" {
		t.Fatalf("Enroll = %+v, created=%v, err=%v", row, created, err)
	}
	if _, _, err := c.Enroll(context.Background(), "c2", "Bearer user"); err == nil {
		t.Fatal("conflict should error")
	} else {
		var apiErr *APIError
		if !errors.As(err, &apiErr) || apiErr.StatusCode != http.StatusConflict || apiErr.ClassStatus != "running" {
			t.Fatalf("conflict err = %v", err)
		}
	}

	rows, counts, err := c.AdminListEnrollments(context.Background(), "c2", "Bearer admin")
	if err != nil || len(rows) != 0 || counts["c1"] != 2 {
		t.Fatalf("AdminListEnrollments = %+v, counts=%v, err=%v", rows, counts, err)
	}
	learners, err := c.ListLearners(context.Background())
	if err != nil || len(learners) != 1 || learners[0].UserID != "sub-1" {
		t.Fatalf("ListLearners = %+v, err=%v", learners, err)
	}

	// 未缓存的读取应失败并带 APIError
	c2 := New("http://127.0.0.1:1")
	c2.HTTP.Timeout = 200 * time.Millisecond
	if _, _, err := c2.Enroll(context.Background(), "c1", "Bearer x"); err == nil {
		t.Fatal("unreachable should error")
	}
}

// 班级展示投影（signup / note / sections）随学习云 Class 下发，qtclass 只解码透传。
func TestListClassesDecodesDisplayProjection(t *testing.T) {
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/classes" {
			http.NotFound(w, r)
			return
		}
		_, _ = w.Write([]byte(`[{"id":"c1","course":"demo","name":"首期","status":"recruiting",
			"signup":{"label":"示例入口","href":"https://example.com/entry"},
			"note":"招生备注",
			"sections":[{"label":"安排","items":["第 1 周","第 2 周"]}]}]`))
	}))
	t.Cleanup(up.Close)

	rows, err := New(up.URL).ListClasses(context.Background())
	if err != nil || len(rows) != 1 {
		t.Fatalf("ListClasses = %+v, err=%v", rows, err)
	}
	row := rows[0]
	if row.Signup == nil || row.Signup.Label != "示例入口" || row.Signup.Href != "https://example.com/entry" {
		t.Fatalf("signup = %+v", row.Signup)
	}
	if row.Note != "招生备注" || len(row.Sections) != 1 || len(row.Sections[0].Items) != 2 {
		t.Fatalf("note/sections = %q %+v", row.Note, row.Sections)
	}
}

func TestListPortfoliosCacheAndStaleFallback(t *testing.T) {
	var calls int32
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/artifacts" {
			http.NotFound(w, r)
			return
		}
		n := atomic.AddInt32(&calls, 1)
		if n > 1 {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		_, _ = w.Write([]byte(`[{"id":"a1","learner_id":"learner-01","class_id":"ai-programming-1","class_name":"AI编程班",
			"title":"连连看","note":"小游戏","state":"已完成","slug":"lianliankan-onet",
			"hosted_url":"https://up.example/content/index.html","content_kind":"html","entry_path":"index.html","link_status":"unknown"}]`))
	}))
	t.Cleanup(up.Close)

	c := New(up.URL)
	rows, err := c.ListPortfolios(context.Background())
	if err != nil || len(rows) != 1 {
		t.Fatalf("ListPortfolios = %+v, err=%v", rows, err)
	}
	got := rows[0]
	if got.Slug != "lianliankan-onet" || got.ContentKind != "html" || got.ClassName != "AI编程班" ||
		got.HostedURL != "https://up.example/content/index.html" || got.EntryPath != "index.html" {
		t.Fatalf("portfolio decode = %+v", got)
	}
	if _, err := c.ListPortfolios(context.Background()); err != nil {
		t.Fatalf("cached ListPortfolios: %v", err)
	}
	if got := atomic.LoadInt32(&calls); got != 1 {
		t.Fatalf("calls = %d, want 1（60s 缓存）", got)
	}

	c.ttl = 0
	rows, err = c.ListPortfolios(context.Background())
	if err != nil || len(rows) != 1 || rows[0].ID != "a1" {
		t.Fatalf("stale fallback = %+v, err=%v", rows, err)
	}
	if got := atomic.LoadInt32(&calls); got != 2 {
		t.Fatalf("calls = %d, want 2", got)
	}
}

func TestGetPortfolioNotFound(t *testing.T) {
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		want := "/learners/lijiehan/portfolios/missing"
		if r.Method != http.MethodGet || r.URL.Path != want {
			http.NotFound(w, r)
			return
		}
		w.WriteHeader(http.StatusNotFound)
		_, _ = w.Write([]byte(`{"error":{"code":"portfolio_not_found","message":"not found"}}`))
	}))
	t.Cleanup(up.Close)

	_, err := New(up.URL).GetPortfolio(context.Background(), "lijiehan", "missing")
	var apiErr *APIError
	if !errors.As(err, &apiErr) || apiErr.StatusCode != http.StatusNotFound {
		t.Fatalf("err = %v, want APIError 404", err)
	}
}

func TestContentPathEscapesSegments(t *testing.T) {
	cases := []struct {
		name, learner, work, rel, want string
	}{
		{"默认入口", "lijiehan", "lianliankan-onet", "", "/learners/lijiehan/portfolios/lianliankan-onet/content"},
		{"多段资源", "li yue", "show not tell", "assets/a b.svg",
			"/learners/li%20yue/portfolios/show%20not%20tell/content/assets/a%20b.svg"},
		{"清理空段与点", "kza", "stall", "/assets/./x.js",
			"/learners/kza/portfolios/stall/content/assets/x.js"},
		{"中文转义", "学员", "作品", "目 录/文件.html",
			"/learners/" + url.PathEscape("学员") + "/portfolios/" + url.PathEscape("作品") +
				"/content/" + url.PathEscape("目 录") + "/" + url.PathEscape("文件.html")},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := ContentPath(tc.learner, tc.work, tc.rel); got != tc.want {
				t.Fatalf("ContentPath = %q, want %q", got, tc.want)
			}
		})
	}
}

func TestQueryPortfoliosFiltersAndLimit(t *testing.T) {
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/portfolios" {
			http.NotFound(w, r)
			return
		}
		_, _ = w.Write([]byte(`[
			{"id":"a1","learner_id":"learner-01-lijiehan","learner_slug":"lijiehan","class_id":"c1","title":"连连看","slug":"w1"},
			{"id":"a2","learner_id":"learner-02-kza","learner_slug":"kza","class_id":"c2","title":"夜市","slug":"w2"},
			{"id":"a3","learner_id":"learner-01-lijiehan","learner_slug":"lijiehan","class_id":"c1","title":"漫画","slug":"w3"}
		]`))
	}))
	t.Cleanup(up.Close)

	c := New(up.URL)

	rows, err := c.QueryPortfolios(context.Background(), PortfolioQuery{ClassID: "c1"})
	if err != nil || len(rows) != 2 {
		t.Fatalf("class filter = %+v err=%v", rows, err)
	}

	rows, err = c.QueryPortfolios(context.Background(), PortfolioQuery{LearnerSlug: "kza"})
	if err != nil || len(rows) != 1 || rows[0].ID != "a2" {
		t.Fatalf("slug filter = %+v err=%v", rows, err)
	}

	rows, err = c.QueryPortfolios(context.Background(), PortfolioQuery{Limit: 1})
	if err != nil || len(rows) != 1 {
		t.Fatalf("limit = %+v err=%v", rows, err)
	}

	rows, err = c.QueryPortfolios(context.Background(), PortfolioQuery{LearnerSlug: "nobody"})
	if err != nil || len(rows) != 0 {
		t.Fatalf("unknown learner = %+v err=%v", rows, err)
	}
}

func TestQueryPortfoliosFallbackLegacyLearnerID(t *testing.T) {
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/portfolios":
			w.WriteHeader(http.StatusNotFound)
		case "/artifacts":
			_, _ = w.Write([]byte(`[{"id":"a1","learner_id":"learner-01-lijiehan","class_id":"c1","title":"连连看"}]`))
		case "/learners":
			_, _ = w.Write([]byte(`[{"id":"learner-01-lijiehan"}]`))
		default:
			http.NotFound(w, r)
		}
	}))
	t.Cleanup(up.Close)

	c := New(up.URL)
	rows, err := c.QueryPortfolios(context.Background(), PortfolioQuery{LearnerSlug: "lijiehan"})
	if err != nil || len(rows) != 1 || rows[0].ID != "a1" {
		t.Fatalf("legacy slug resolve = %+v err=%v", rows, err)
	}
}

func TestOpenContentStreams(t *testing.T) {
	const payload = "BINARY-CONTENT"
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/learners/l/portfolios/w/content/app.js" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/javascript")
		_, _ = w.Write([]byte(payload))
	}))
	t.Cleanup(up.Close)

	c := New(up.URL)
	body, header, status, err := c.OpenContent(context.Background(), "/learners/l/portfolios/w/content/app.js")
	if err != nil || status != http.StatusOK {
		t.Fatalf("OpenContent status=%d err=%v", status, err)
	}
	defer body.Close()
	got, _ := io.ReadAll(body)
	if string(got) != payload || header.Get("Content-Type") != "text/javascript" {
		t.Fatalf("body=%q ct=%q", got, header.Get("Content-Type"))
	}
}
