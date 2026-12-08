package content

import (
	"encoding/json"
	"sync"
)

// Cohort 班级里可用于守卫的字段：报名只认 id 与招生状态，
// 展示用的其余字段仍走原样下发（/cohorts、/content），不在这里重复建模。
type Cohort struct {
	ID     string `json:"id"`
	Course string `json:"course"`
	Name   string `json:"name"`
	Status string `json:"status"`
}

var (
	cohortsOnce   sync.Once
	cohortsParsed []Cohort
	cohortsErr    error
)

// Cohorts 解析后的班级表（解析一次后缓存）。
func Cohorts() ([]Cohort, error) {
	cohortsOnce.Do(func() {
		cohortsErr = json.Unmarshal(cohortsJSON, &cohortsParsed)
	})
	return cohortsParsed, cohortsErr
}

// CohortStatus 按 id 取招生状态；没有该班级时 ok=false。
func CohortStatus(id string) (string, bool) {
	rows, err := Cohorts()
	if err != nil {
		return "", false
	}
	for _, row := range rows {
		if row.ID == id {
			return row.Status, true
		}
	}
	return "", false
}
