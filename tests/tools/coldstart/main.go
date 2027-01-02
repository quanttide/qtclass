// 冷启动模拟代理：挡在 qtclass-provider 前面，按需让内容接口先返回若干次 502/503/504，
// 同时把经过的请求路径记到日志里，供端到端场景断言页面没有请求 /content。
package main

import (
	"encoding/json"
	"flag"
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"strconv"
	"strings"
	"sync"
)

var contentPaths = map[string]bool{
	"/levels":  true,
	"/courses": true,
	"/classes": true,
	"/examples": true,
	"/lessons": true,
}

type state struct {
	mu       sync.Mutex
	failures int
	statuses []int
	counts   map[string]int
	logMu    sync.Mutex
	logFile  *os.File
	upstream *httputil.ReverseProxy
}

func (s *state) logRequest(method, path string) {
	if s.logFile == nil {
		return
	}
	s.logMu.Lock()
	defer s.logMu.Unlock()
	_, _ = s.logFile.WriteString(method + " " + path + "\n")
}

func (s *state) configure(failures int, statuses []int) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.failures = failures
	s.statuses = statuses
	s.counts = map[string]int{}
}

func (s *state) maybeFail(w http.ResponseWriter, r *http.Request) bool {
	if !contentPaths[r.URL.Path] {
		return false
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.failures <= 0 {
		return false
	}
	n := s.counts[r.URL.Path]
	if n >= s.failures {
		return false
	}
	s.counts[r.URL.Path] = n + 1
	status := s.statuses[n%len(s.statuses)]
	origin := r.Header.Get("Origin")
	if origin == "" {
		origin = "*"
	}
	w.Header().Set("Access-Control-Allow-Origin", origin)
	w.Header().Set("Vary", "Origin")
	w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept")
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]string{"error": "cold_start"})
	return true
}

func main() {
	listen := flag.String("listen", "127.0.0.1:18081", "监听地址")
	upstreamRaw := flag.String("upstream", "http://127.0.0.1:18082", "provider 后端地址")
	logPath := flag.String("log", "", "请求日志路径")
	flag.Parse()

	target, err := url.Parse(*upstreamRaw)
	if err != nil {
		log.Fatalf("bad upstream: %v", err)
	}
	st := &state{counts: map[string]int{}, upstream: httputil.NewSingleHostReverseProxy(target)}
	if *logPath != "" {
		f, err := os.OpenFile(*logPath, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
		if err != nil {
			log.Fatalf("open log: %v", err)
		}
		defer f.Close()
		st.logFile = f
	}

	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/__coldstart":
			failures, _ := strconv.Atoi(r.URL.Query().Get("failures"))
			statuses := []int{502, 503, 504}
			if raw := r.URL.Query().Get("statuses"); raw != "" {
				parts := strings.Split(raw, ",")
				parsed := make([]int, 0, len(parts))
				for _, part := range parts {
					if n, err := strconv.Atoi(strings.TrimSpace(part)); err == nil {
						parsed = append(parsed, n)
					}
				}
				if len(parsed) > 0 {
					statuses = parsed
				}
			}
			st.configure(failures, statuses)
			w.Header().Set("Content-Type", "application/json")
			_ = json.NewEncoder(w).Encode(map[string]any{"failures": failures, "statuses": statuses})
			return
		}
		if strings.HasPrefix(r.URL.Path, "/__coldstart/") {
			st.configure(0, []int{502, 503, 504})
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"reset":true}`))
			return
		}
		st.logRequest(r.Method, r.URL.Path)
		if st.maybeFail(w, r) {
			return
		}
		st.upstream.ServeHTTP(w, r)
	})

	log.Printf("coldstart proxy on %s → %s", *listen, *upstreamRaw)
	if err := http.ListenAndServe(*listen, handler); err != nil {
		log.Fatalf("coldstart proxy error: %v", err)
	}
}
