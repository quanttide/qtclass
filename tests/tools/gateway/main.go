// 本地网关：把 /qtcloud-auth/* 前缀转发到身份云，并为 qtcloud-learn 的班级读取面
// 回放合成夹具（测试专用，生产走真学习云）。
//
// 为什么要它：qtclass-provider 的上游基址是 `<API_BASE>/qtcloud-auth`、`<API_BASE>/qtcloud-learn`，
// 线上由云 API 网关做这条映射；本地直连身份云时就少了一段，客户端与 provider 的地址口径会跟线上不一致。
// 这个工具补上那段，顺带回 CORS 预检——浏览器带 Authorization 请求前必先问一次，
// 不处理预检会被前端当成「没登录」。
package main

import (
	"encoding/json"
	"flag"
	"io"
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"
)

func main() {
	listen := flag.String("listen", "127.0.0.1:18080", "监听地址")
	upstream := flag.String("auth", "http://127.0.0.1:18090", "身份云地址")
	prefix := flag.String("prefix", "/qtcloud-auth", "前缀")
	learnFixture := flag.String("learn-fixture", "", "学习云班级夹具（classes.json）路径；给了就回放 /qtcloud-learn/classes")
	learnStore := flag.String("learn-store", "", "学习云报名落盘文件（JSON 数组，旧 store 形状）")
	flag.Parse()

	var learn *learnMock
	if *learnFixture != "" {
		learn = newLearnMock(*learnFixture, *learnStore, *upstream)
	}

	target, err := url.Parse(*upstream)
	if err != nil {
		log.Fatalf("bad upstream: %v", err)
	}

	proxy := &httputil.ReverseProxy{
		Director: func(req *http.Request) {
			req.URL.Scheme = target.Scheme
			req.URL.Host = target.Host
			req.URL.Path = strings.TrimPrefix(req.URL.Path, *prefix)
			req.Host = target.Host
		},
	}

	mux := http.NewServeMux()
	mux.Handle(*prefix+"/", proxy)
	if learn != nil {
		mux.HandleFunc("GET /qtcloud-learn/classes", func(w http.ResponseWriter, r *http.Request) {
			http.ServeFile(w, r, *learnFixture)
		})
		mux.HandleFunc("GET /qtcloud-learn/classes/{id}", learn.handleClass)
		mux.HandleFunc("PUT /qtcloud-learn/classes/{id}", func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"id":"` + r.PathValue("id") + `","course":"demo-code","name":"首期","status":"running"}`))
		})
		mux.HandleFunc("POST /qtcloud-learn/classes/{id}/enrollments", learn.handleEnroll)
		mux.HandleFunc("GET /qtcloud-learn/enrollments", learn.handleListEnrollments)
		mux.HandleFunc("GET /qtcloud-learn/learners", learn.handleLearners)
	}

	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// /qtcloud-auth/* 由身份云自己处理 CORS（含预检），网关不再叠一层重复响应头，
		// 否则浏览器会因合并且非法的 Access-Control-Allow-Origin 拒绝跨域请求。
		if strings.HasPrefix(r.URL.Path, *prefix+"/") {
			mux.ServeHTTP(w, r)
			return
		}
		if origin := r.Header.Get("Origin"); origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Max-Age", "600")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		mux.ServeHTTP(w, r)
	})

	log.Printf("gateway on %s → %s%s/*", *listen, *upstream, *prefix)
	if err := http.ListenAndServe(*listen, handler); err != nil {
		log.Fatalf("gateway error: %v", err)
	}
}


// ── 学习云本地夹具扩展：报名 / 名单 / 学习者 ──
// provider 现已把报名与名单代理到 <API_BASE>/qtcloud-learn；本地栈用内存状态回放，
// 并按旧 store 形状落盘（classId/subject/username/createdAt）供端到端场景对账。

type learnClass struct {
	ID     string `json:"id"`
	Status string `json:"status"`
}

type learnEnrollment struct {
	ClassID   string `json:"classId"`
	Subject   string `json:"subject"`
	Username  string `json:"username"`
	CreatedAt string `json:"createdAt"`
}

type learnMock struct {
	mu         sync.Mutex
	authURL    string
	classes    []learnClass
	rows       []learnEnrollment
	storePath  string
}

func newLearnMock(classesPath, storePath, authURL string) *learnMock {
	m := &learnMock{authURL: authURL, storePath: storePath}
	if data, err := os.ReadFile(classesPath); err == nil {
		_ = json.Unmarshal(data, &m.classes)
	} else {
		log.Printf("learn mock: read classes: %v", err)
	}
	if storePath != "" {
		if data, err := os.ReadFile(storePath); err == nil && len(data) > 0 {
			_ = json.Unmarshal(data, &m.rows)
		}
	}
	return m
}

type learnUser struct {
	Sub      string `json:"sub"`
	Username string `json:"username"`
	Role     string `json:"role"`
}

func (m *learnMock) authenticate(r *http.Request) (learnUser, bool) {
	var user learnUser
	req, err := http.NewRequest(http.MethodGet, m.authURL+"/userinfo", nil)
	if err != nil {
		return user, false
	}
	if auth := r.Header.Get("Authorization"); auth != "" {
		req.Header.Set("Authorization", auth)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return user, false
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return user, false
	}
	if err := json.NewDecoder(resp.Body).Decode(&user); err != nil || user.Sub == "" {
		return user, false
	}
	return user, true
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

func (m *learnMock) persistLocked() {
	if m.storePath == "" {
		return
	}
	data, err := json.Marshal(m.rows)
	if err != nil {
		return
	}
	if err := os.WriteFile(m.storePath, data, 0o644); err != nil {
		log.Printf("learn mock: persist: %v", err)
	}
}

func (m *learnMock) handleClass(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	for _, cls := range m.classes {
		if cls.ID == id {
			writeJSON(w, http.StatusOK, cls)
			return
		}
	}
	writeJSON(w, http.StatusNotFound, map[string]string{"error": "class_not_found"})
}

func (m *learnMock) handleEnroll(w http.ResponseWriter, r *http.Request) {
	user, ok := m.authenticate(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "authorization_required"})
		return
	}
	id := r.PathValue("id")
	var found *learnClass
	for i := range m.classes {
		if m.classes[i].ID == id {
			found = &m.classes[i]
			break
		}
	}
	if found == nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "class_not_found"})
		return
	}
	if found.Status != "recruiting" {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "class_not_open", "status": found.Status})
		return
	}
	_, _ = io.Copy(io.Discard, r.Body)
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, row := range m.rows {
		if row.ClassID == id && row.Subject == user.Sub {
			writeJSON(w, http.StatusOK, map[string]any{
				"enrollment": map[string]string{
					"class_id":   row.ClassID,
					"learner_id": "learner-" + row.Subject,
					"username":   row.Username,
					"created_at": row.CreatedAt,
				},
				"created": false,
			})
			return
		}
	}
	row := learnEnrollment{
		ClassID:   id,
		Subject:   user.Sub,
		Username:  user.Username,
		CreatedAt: time.Now().UTC().Format(time.RFC3339),
	}
	m.rows = append(m.rows, row)
	m.persistLocked()
	writeJSON(w, http.StatusCreated, map[string]any{
		"enrollment": map[string]string{
			"class_id":   row.ClassID,
			"learner_id": "learner-" + row.Subject,
			"username":   row.Username,
			"created_at": row.CreatedAt,
		},
		"created": true,
	})
}

func (m *learnMock) handleListEnrollments(w http.ResponseWriter, r *http.Request) {
	user, ok := m.authenticate(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "authorization_required"})
		return
	}
	filterClass := r.URL.Query().Get("class_id")
	m.mu.Lock()
	defer m.mu.Unlock()
	counts := map[string]int{}
	selected := make([]learnEnrollment, 0, len(m.rows))
	for _, row := range m.rows {
		counts[row.ClassID]++
		if user.Role != "admin" && row.Subject != user.Sub {
			continue
		}
		if filterClass != "" && row.ClassID != filterClass {
			continue
		}
		selected = append(selected, row)
	}
	out := make([]map[string]string, 0, len(selected))
	for _, row := range selected {
		out = append(out, map[string]string{
			"class_id":   row.ClassID,
			"learner_id": "learner-" + row.Subject,
			"username":   row.Username,
			"created_at": row.CreatedAt,
		})
	}
	writeJSON(w, http.StatusOK, map[string]any{"enrollments": out, "counts": counts})
}

func (m *learnMock) handleLearners(w http.ResponseWriter, r *http.Request) {
	m.mu.Lock()
	defer m.mu.Unlock()
	seen := map[string]bool{}
	out := make([]map[string]string, 0)
	for _, row := range m.rows {
		if seen[row.Subject] {
			continue
		}
		seen[row.Subject] = true
		out = append(out, map[string]string{
			"id":      "learner-" + row.Subject,
			"user_id": row.Subject,
		})
	}
	writeJSON(w, http.StatusOK, out)
}
