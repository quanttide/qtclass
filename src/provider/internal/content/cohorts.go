package content

import (
	"encoding/json"
	"fmt"
)

// Cohort 班级里可用于守卫的字段：报名只认 id 与招生状态，
// 展示用的其余字段仍走原样下发（/cohorts、/content），不在这里重复建模。
type Cohort struct {
	ID     string `json:"id"`
	Course string `json:"course"`
	Name   string `json:"name"`
	Status string `json:"status"`
}

// NewCohortLookup 从内容源取班级状态，给报名守卫用。
// 每次读 cohorts 载荷再解析（几 KB）：班级表改了立即生效，不缓存旧表。
// 内容读失败时报错而不是回「班不存在」——内容失联和班不存在是两回事。
func NewCohortLookup(src Source) func(id string) (status string, ok bool, err error) {
	return func(id string) (string, bool, error) {
		raw, err := src.Cohorts()
		if err != nil {
			return "", false, err
		}
		var rows []Cohort
		if err := json.Unmarshal(raw, &rows); err != nil {
			return "", false, fmt.Errorf("content: 解析班级表: %w", err)
		}
		for _, row := range rows {
			if row.ID == id {
				return row.Status, true, nil
			}
		}
		return "", false, nil
	}
}
