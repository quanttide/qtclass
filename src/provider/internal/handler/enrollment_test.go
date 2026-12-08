package handler

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/quanttide/qtclass-provider/internal/store"
)

// newEnrollServer 起一个身份云 mock + 报名处理器，班级表用两条：一条招生中，一条已开班。
func newEnrollServer(t *testing.T, authStatus int) (http.Handler, func() []store.Enrollment) {
	t.Helper()

	auth := http.NewServeMux()
	auth.HandleFunc("GET /userinfo", func(w http.ResponseWriter, r *http.Request) {
		if authStatus != http.StatusOK {
			w.WriteHeader(authStatus)
			return
		}
		_, _ = w.Write([]byte(`{"sub":"sub-1","username":"zhangsan","nickname":"张三"}`))
	})
	up := httptest.NewServer(auth)
	t.Cleanup(up.Close)

	st, err := store.Open(filepath.Join(t.TempDir(), "enrollments.json"))
	if err != nil {
		t.Fatal(err)
	}
	statuses := map[string]string{"ai-programming-1": "recruiting", "production-internship-1": "running"}
	h := NewEnrollmentHandler(
		&AuthClient{BaseURL: up.URL, Client: http.DefaultClient},
		st,
		func(id string) (string, bool) {
			s, ok := statuses[id]
			return s, ok
		},
	)

	mux := http.NewServeMux()
	mux.HandleFunc("POST /enroll", h.Enroll)
	mux.HandleFunc("GET /enrollments", h.List)
	return mux, func() []store.Enrollment { return st.BySubject("sub-1") }
}

func doEnroll(t *testing.T, h http.Handler, cohortID, authorization string) *httptest.ResponseRecorder {
	t.Helper()
	body := `{"cohortId":"` + cohortID + `"}`
	req := httptest.NewRequest(http.MethodPost, "/enroll", strings.NewReader(body))
	if authorization != "" {
		req.Header.Set("Authorization", authorization)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestEnrollCreatesRecord(t *testing.T) {
	h, rows := newEnrollServer(t, http.StatusOK)

	rec := doEnroll(t, h, "ai-programming-1", "Bearer jwt-1")
	if rec.Code != http.StatusCreated {
		t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
	}

	var resp enrollResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if !resp.Created || resp.Enrollment.Subject != "sub-1" || resp.Enrollment.CohortID != "ai-programming-1" {
		t.Fatalf("resp = %+v", resp)
	}
	if got := rows(); len(got) != 1 {
		t.Fatalf("落库记录 = %+v", got)
	}
}

func TestEnrollTwiceReturnsExisting(t *testing.T) {
	h, rows := newEnrollServer(t, http.StatusOK)

	doEnroll(t, h, "ai-programming-1", "Bearer jwt-1")
	rec := doEnroll(t, h, "ai-programming-1", "Bearer jwt-1")

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200（幂等）", rec.Code)
	}
	var resp enrollResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if resp.Created {
		t.Fatal("重复报名 created = true")
	}
	if got := rows(); len(got) != 1 {
		t.Fatalf("记录数 = %d, want 1", len(got))
	}
}

func TestEnrollRequiresAuthorization(t *testing.T) {
	h, rows := newEnrollServer(t, http.StatusOK)

	rec := doEnroll(t, h, "ai-programming-1", "")
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", rec.Code)
	}
	if got := rows(); len(got) != 0 {
		t.Fatalf("无凭据却落了记录：%+v", got)
	}
}

func TestEnrollRejectsInvalidToken(t *testing.T) {
	h, _ := newEnrollServer(t, http.StatusUnauthorized)

	rec := doEnroll(t, h, "ai-programming-1", "Bearer bad")
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", rec.Code)
	}
}

func TestEnrollReportsAuthUpstreamFailure(t *testing.T) {
	h, _ := newEnrollServer(t, http.StatusInternalServerError)

	rec := doEnroll(t, h, "ai-programming-1", "Bearer jwt-1")
	if rec.Code != http.StatusBadGateway {
		t.Fatalf("status = %d, want 502（身份云不可用不自行放行）", rec.Code)
	}
}

func TestEnrollUnknownCohort(t *testing.T) {
	h, _ := newEnrollServer(t, http.StatusOK)

	rec := doEnroll(t, h, "no-such-cohort", "Bearer jwt-1")
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}
}

func TestEnrollClosedCohortConflicts(t *testing.T) {
	h, _ := newEnrollServer(t, http.StatusOK)

	rec := doEnroll(t, h, "production-internship-1", "Bearer jwt-1")
	if rec.Code != http.StatusConflict {
		t.Fatalf("status = %d, want 409", rec.Code)
	}
	if !strings.Contains(rec.Body.String(), `"status":"running"`) {
		t.Fatalf("响应应带上实际状态：%s", rec.Body.String())
	}
}

func TestEnrollRejectsEmptyBody(t *testing.T) {
	h, _ := newEnrollServer(t, http.StatusOK)

	req := httptest.NewRequest(http.MethodPost, "/enroll", strings.NewReader(`{}`))
	req.Header.Set("Authorization", "Bearer jwt-1")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rec.Code)
	}
}

func TestListEnrollments(t *testing.T) {
	h, _ := newEnrollServer(t, http.StatusOK)
	doEnroll(t, h, "ai-programming-1", "Bearer jwt-1")

	req := httptest.NewRequest(http.MethodGet, "/enrollments", nil)
	req.Header.Set("Authorization", "Bearer jwt-1")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d", rec.Code)
	}
	var resp listResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if len(resp.Enrollments) != 1 || resp.Enrollments[0].CohortID != "ai-programming-1" {
		t.Fatalf("resp = %+v", resp)
	}
}

func TestListEnrollmentsEmptyIsArray(t *testing.T) {
	h, _ := newEnrollServer(t, http.StatusOK)

	req := httptest.NewRequest(http.MethodGet, "/enrollments", nil)
	req.Header.Set("Authorization", "Bearer jwt-1")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if !strings.Contains(rec.Body.String(), `"enrollments":[]`) {
		t.Fatalf("空列表应是 []，不是 null：%s", rec.Body.String())
	}
}
