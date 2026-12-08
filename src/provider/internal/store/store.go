// Package store 承载报名记录的仓内存储。
//
// 单文件 JSON + 互斥锁，写入走临时文件 + rename（原子替换，断电不留半截）。
// 现阶段是本地盘：FC 容器内即 /tmp，容器回收会丢；正式招生前须换持久介质，
// 状态见 ROADMAP「自带存储」。记录以身份云 sub 为主键之一，不存账号密码一类的凭据。
package store

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// Enrollment 一条报名记录：谁（身份云 sub / 用户名）、报了哪个班、什么时候。
type Enrollment struct {
	Subject   string    `json:"subject"`
	Username  string    `json:"username"`
	CohortID  string    `json:"cohortId"`
	CreatedAt time.Time `json:"createdAt"`
}

// Store 报名记录的单一写入点。并发安全，进程内互斥。
type Store struct {
	mu   sync.Mutex
	path string
	rows []Enrollment
}

// Open 打开（不存在则新建）报名记录文件。父目录自动创建。
func Open(path string) (*Store, error) {
	if path == "" {
		return nil, fmt.Errorf("store path is empty")
	}
	s := &Store{path: path}
	if err := s.load(); err != nil {
		return nil, err
	}
	return s, nil
}

func (s *Store) load() error {
	body, err := os.ReadFile(s.path)
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return fmt.Errorf("read store: %w", err)
	}
	if len(body) == 0 {
		return nil
	}
	if err := json.Unmarshal(body, &s.rows); err != nil {
		return fmt.Errorf("parse store: %w", err)
	}
	return nil
}

// Enroll 记一条报名。同一人同一班重复报名不报错，返回既有记录，created=false——
// 报名是意愿确认，重复提交不该变成两条账。
func (s *Store) Enroll(e Enrollment) (Enrollment, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	for _, row := range s.rows {
		if row.Subject == e.Subject && row.CohortID == e.CohortID {
			return row, false, nil
		}
	}

	if e.CreatedAt.IsZero() {
		e.CreatedAt = time.Now().UTC()
	}
	s.rows = append(s.rows, e)
	if err := s.flush(); err != nil {
		// 落盘失败就回滚内存，不留下一条只在内存里的报名
		s.rows = s.rows[:len(s.rows)-1]
		return Enrollment{}, false, err
	}
	return e, true, nil
}

// All 全部报名记录，按记录先后；cohortID 非空时只取该班。
func (s *Store) All(cohortID string) []Enrollment {
	s.mu.Lock()
	defer s.mu.Unlock()

	rows := make([]Enrollment, 0, len(s.rows))
	for _, row := range s.rows {
		if cohortID == "" || row.CohortID == cohortID {
			rows = append(rows, row)
		}
	}
	return rows
}

// Counts 各班报名数（班级 id → 条数），用于后台一眼看班里的量。
func (s *Store) Counts() map[string]int {
	s.mu.Lock()
	defer s.mu.Unlock()

	counts := make(map[string]int, len(s.rows))
	for _, row := range s.rows {
		counts[row.CohortID]++
	}
	return counts
}

// BySubject 某人的全部报名，按记录先后。
func (s *Store) BySubject(subject string) []Enrollment {
	s.mu.Lock()
	defer s.mu.Unlock()

	rows := make([]Enrollment, 0, len(s.rows))
	for _, row := range s.rows {
		if row.Subject == subject {
			rows = append(rows, row)
		}
	}
	return rows
}

func (s *Store) flush() error {
	if dir := filepath.Dir(s.path); dir != "" && dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return fmt.Errorf("create store dir: %w", err)
		}
	}
	body, err := json.MarshalIndent(s.rows, "", "  ")
	if err != nil {
		return fmt.Errorf("marshal store: %w", err)
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, body, 0o644); err != nil {
		return fmt.Errorf("write store: %w", err)
	}
	if err := os.Rename(tmp, s.path); err != nil {
		return fmt.Errorf("replace store: %w", err)
	}
	return nil
}
