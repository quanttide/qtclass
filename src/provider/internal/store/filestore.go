package store

// file 驱动：单文件 JSON + 互斥锁，写入走临时文件 + rename（原子替换，断电不留半截）。
// 进程内互斥足够（同进程多 goroutine）；跨进程/跨实例共享不是它的目标，生产走 oss 驱动。

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"
)

type fileStore struct {
	mu   sync.Mutex
	path string
	rows []Enrollment
}

func newFileStore(path string) (Store, error) {
	if path == "" {
		return nil, fmt.Errorf("store path is empty")
	}
	s := &fileStore{path: path}
	if err := s.load(); err != nil {
		return nil, err
	}
	return s, nil
}

func (s *fileStore) load() error {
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

func (s *fileStore) Enroll(e Enrollment) (Enrollment, bool, error) {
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

func (s *fileStore) All(cohortID string) ([]Enrollment, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	rows := make([]Enrollment, 0, len(s.rows))
	for _, row := range s.rows {
		if cohortID == "" || row.CohortID == cohortID {
			rows = append(rows, row)
		}
	}
	sortByCreatedAt(rows)
	return rows, nil
}

func (s *fileStore) Counts() (map[string]int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	counts := make(map[string]int, len(s.rows))
	for _, row := range s.rows {
		counts[row.CohortID]++
	}
	return counts, nil
}

func (s *fileStore) BySubject(subject string) ([]Enrollment, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	rows := make([]Enrollment, 0, len(s.rows))
	for _, row := range s.rows {
		if row.Subject == subject {
			rows = append(rows, row)
		}
	}
	sortByCreatedAt(rows)
	return rows, nil
}

// sortByCreatedAt 统一读序：文件驱动按写入顺序，oss 驱动按对象里的报名时间，
// 两边都归到「按报名先后」，接口语义一致。
func sortByCreatedAt(rows []Enrollment) {
	sort.SliceStable(rows, func(i, j int) bool {
		return rows[i].CreatedAt.Before(rows[j].CreatedAt)
	})
}

func (s *fileStore) flush() error {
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
