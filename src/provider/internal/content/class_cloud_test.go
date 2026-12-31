package content

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/quanttide/qtclass-provider/internal/learn"
)

type fakeLearning struct {
	classes []learn.Class
	err     error
}

func (f *fakeLearning) ListClasses(context.Context) ([]learn.Class, error) {
	if f.err != nil {
		return nil, f.err
	}
	return f.classes, nil
}

// 班级原样来自学习云：核心字段与展示投影（signup / note / sections）都由学习云下发，qtclass 不合并、不另存。
func TestClassesForwardsLearningClasses(t *testing.T) {
	fake := &fakeLearning{classes: []learn.Class{
		{
			ID: "demo-a", Course: "c1", Name: "首期", Status: "running", Quota: "免费 5 名",
			CreatedAt: "2026-01-01T00:00:00Z", UpdatedAt: "2026-01-02T00:00:00Z",
			Signup:   &learn.Signup{Label: "示例入口", Href: "https://example.com/entry"},
			Note:     "保留备注",
			Sections: []learn.Section{{Label: "安排", Items: []string{"第 1 周"}}},
		},
		{ID: "demo-b", Course: "c2", Name: "二期", Status: "recruiting"},
	}}
	src := NewAggregate(nil, fake)

	raw, err := src.Classes()
	if err != nil {
		t.Fatalf("Classes: %v", err)
	}
	var rows []map[string]any
	if err := json.Unmarshal(raw, &rows); err != nil {
		t.Fatal(err)
	}
	if len(rows) != 2 {
		t.Fatalf("rows = %+v, want 2", rows)
	}
	a := rows[0]
	if a["id"] != "demo-a" || a["name"] != "首期" || a["status"] != "running" || a["quota"] != "免费 5 名" {
		t.Fatalf("demo-a core = %+v", a)
	}
	if a["note"] != "保留备注" || a["sections"] == nil || a["signup"] == nil {
		t.Fatalf("展示投影应随学习云 Class 下发: %+v", a)
	}
	if a["created_at"] != "2026-01-01T00:00:00Z" || a["updated_at"] != "2026-01-02T00:00:00Z" {
		t.Fatalf("学习云班级时间戳应透传: %+v", a)
	}
	b := rows[1]
	if b["id"] != "demo-b" || b["status"] != "recruiting" {
		t.Fatalf("demo-b = %+v", b)
	}
	if _, ok := b["signup"]; ok {
		t.Fatalf("学习云无 signup 时不应凭空造字段: %+v", b)
	}
}

func TestClassesEmptyAndRequiresLearning(t *testing.T) {
	raw, err := NewAggregate(nil, &fakeLearning{}).Classes()
	if err != nil || string(raw) != "[]" {
		t.Fatalf("空班级表应下发 []: raw=%s err=%v", raw, err)
	}
	if _, err := NewAggregate(nil, nil).Classes(); err == nil {
		t.Fatal("未配置学习云应报错")
	}
}
