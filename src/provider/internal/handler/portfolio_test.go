package handler

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/quanttide/qtclass-provider/internal/learn"
)

// newPortfolioHandlerWithMock 起一个模拟学习云的 server（learn client 直连，不带网关前缀），
// 并返回绑定到它的 PortfolioHandler 与 mock server。
func newPortfolioHandlerWithMock(t *testing.T, h http.HandlerFunc) (*PortfolioHandler, *httptest.Server) {
	t.Helper()
	up := httptest.NewServer(h)
	t.Cleanup(up.Close)
	return NewPortfolioHandler(learn.New(up.URL)), up
}

func perform(h http.HandlerFunc, method, target string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, target, nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestPortfolioList_OK(t *testing.T) {
	h, _ := newPortfolioHandlerWithMock(t, func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/portfolios" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`[
			{"id":"a1","learner_id":"learner-01","learner_slug":"lijiehan","learner_name":"李婕菡",
			 "class_id":"c1","class_name":"AI编程班","title":"连连看","state":"已完成","slug":"lianliankan-onet","content_kind":"html"},
			{"id":"a2","learner_id":"learner-02","learner_slug":"kza","learner_name":"KZA",
			 "class_id":"c2","class_name":"AI创意班","title":"夜市","state":"已完成","slug":"stall"}
		]`))
	})

	rec := perform(h.List, http.MethodGet, "/portfolios?limit=10")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rec.Code, rec.Body.String())
	}
	body := rec.Body.String()
	if !strings.Contains(body, `"learner_slug":"lijiehan"`) || !strings.Contains(body, `"learner_name":"李婕菡"`) {
		t.Fatalf("missing learner identity: %s", body)
	}
	if !strings.Contains(body, "连连看") || !strings.Contains(body, "夜市") {
		t.Fatalf("missing rows: %s", body)
	}
}

func TestPortfolioList_InvalidLimit(t *testing.T) {
	h, _ := newPortfolioHandlerWithMock(t, func(w http.ResponseWriter, _ *http.Request) {
		t.Fatal("upstream should not be called for invalid limit")
	})
	rec := perform(h.List, http.MethodGet, "/portfolios?limit=abc")
	if rec.Code != http.StatusBadRequest || !strings.Contains(rec.Body.String(), "invalid limit") {
		t.Fatalf("got %d %s", rec.Code, rec.Body.String())
	}
}

func TestPortfolioList_StripsInternalNoteAndKeepsURL(t *testing.T) {
	h, _ := newPortfolioHandlerWithMock(t, func(w http.ResponseWriter, _ *http.Request) {
		// 模拟旧 /artifacts 全量投影（含内部 note 与 url），验证 qtclass 稳定视图剔除 note。
		_, _ = w.Write([]byte(`[
			{"id":"a1","learner_id":"learner-01","class_id":"c1","title":"连连看","note":"内部备注SECRET","state":"已完成","url":"https://example.com/src","slug":"w1"}
		]`))
	})
	rec := perform(h.List, http.MethodGet, "/portfolios")
	if rec.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", rec.Code, rec.Body.String())
	}
	body := rec.Body.String()
	if strings.Contains(body, "内部备注SECRET") || strings.Contains(body, `"note"`) {
		t.Fatalf("internal note leaked through stable view: %s", body)
	}
	if !strings.Contains(body, `"url":"https://example.com/src"`) {
		t.Fatalf("url missing for lite fallback: %s", body)
	}
}

func TestPortfolioList_UpstreamErrorMaps502(t *testing.T) {
	h, _ := newPortfolioHandlerWithMock(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	})
	rec := perform(h.List, http.MethodGet, "/portfolios")
	if rec.Code != http.StatusBadGateway || !strings.Contains(rec.Body.String(), "learn unavailable") {
		t.Fatalf("got %d %s", rec.Code, rec.Body.String())
	}
}

func TestPortfolioGet_OK(t *testing.T) {
	h, _ := newPortfolioHandlerWithMock(t, func(w http.ResponseWriter, r *http.Request) {
		want := "/learners/lijiehan/portfolios/lianliankan-onet"
		if r.URL.Path != want {
			http.NotFound(w, r)
			return
		}
		_, _ = w.Write([]byte(`{"id":"a1","learner_slug":"lijiehan","learner_name":"李婕菡",
			"class_id":"c1","title":"连连看","slug":"lianliankan-onet"}`))
	})

	req := httptest.NewRequest(http.MethodGet, "/learners/lijiehan/portfolios/lianliankan-onet", nil)
	req.SetPathValue("learnerSlug", "lijiehan")
	req.SetPathValue("workSlug", "lianliankan-onet")
	rec := httptest.NewRecorder()
	h.Get(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "连连看") {
		t.Fatalf("got %d %s", rec.Code, rec.Body.String())
	}
}

func TestPortfolioGet_NotFound(t *testing.T) {
	h, _ := newPortfolioHandlerWithMock(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusNotFound)
		_, _ = w.Write([]byte(`{"error":{"code":"portfolio_not_found"}}`))
	})
	req := httptest.NewRequest(http.MethodGet, "/learners/x/portfolios/missing", nil)
	req.SetPathValue("learnerSlug", "x")
	req.SetPathValue("workSlug", "missing")
	rec := httptest.NewRecorder()
	h.Get(rec, req)
	if rec.Code != http.StatusNotFound || !strings.Contains(rec.Body.String(), "portfolio not found") {
		t.Fatalf("got %d %s", rec.Code, rec.Body.String())
	}
}

func TestPortfolioContent_StreamsAndInline(t *testing.T) {
	const html = "<!doctype html><title>连连看</title><canvas id=game></canvas>"
	h, _ := newPortfolioHandlerWithMock(t, func(w http.ResponseWriter, r *http.Request) {
		wantPrefix := "/learners/lijiehan/portfolios/lianliankan-onet/content/index.html"
		if r.URL.Path != wantPrefix {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=30")
		w.Header().Set("ETag", `"abc"`)
		w.Header().Set("Content-Disposition", "attachment")
		_, _ = w.Write([]byte(html))
	})

	req := httptest.NewRequest(http.MethodGet, "/learners/lijiehan/portfolios/lianliankan-onet/content/index.html", nil)
	req.SetPathValue("learnerSlug", "lijiehan")
	req.SetPathValue("workSlug", "lianliankan-onet")
	req.SetPathValue("path", "index.html")
	rec := httptest.NewRecorder()
	h.Content(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rec.Code, rec.Body.String())
	}
	if rec.Body.String() != html {
		t.Fatalf("stream body mismatch: %q", rec.Body.String())
	}
	if ct := rec.Header().Get("Content-Type"); !strings.Contains(ct, "text/html") {
		t.Fatalf("content-type = %q", ct)
	}
	if cd := rec.Header().Values("Content-Disposition"); len(cd) != 1 || cd[0] != "inline" {
		t.Fatalf("content-disposition values = %v, want only [inline]", cd)
	}
	if etag := rec.Header().Get("ETag"); etag != `"abc"` {
		t.Fatalf("etag = %q", etag)
	}
	if nosniff := rec.Header().Get("X-Content-Type-Options"); nosniff != "nosniff" {
		t.Fatalf("nosniff = %q", nosniff)
	}
}

func TestPortfolioContent_Upstream404(t *testing.T) {
	h, _ := newPortfolioHandlerWithMock(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusNotFound)
	})
	req := httptest.NewRequest(http.MethodGet, "/learners/l/portfolios/w/content/missing.js", nil)
	req.SetPathValue("learnerSlug", "l")
	req.SetPathValue("workSlug", "w")
	req.SetPathValue("path", "missing.js")
	rec := httptest.NewRecorder()
	h.Content(rec, req)
	// 透传上游 404 状态，body 为空；handler 不把它改写成 502（OpenContent 拿到的是响应而非传输错误）。
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}
}
