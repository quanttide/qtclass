package content

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/quanttide/qtclass-provider/internal/learn"
)

// classesPayload 原样下发学习云班级：核心字段与展示投影（signup / note / sections）都以学习云 Class 为准。
func (a *aggregate) classesPayload() ([]byte, error) {
	if a.learning == nil {
		return nil, fmt.Errorf("content: 学习云未配置")
	}
	classes, err := a.learning.ListClasses(context.Background())
	if err != nil {
		return nil, err
	}
	if classes == nil {
		classes = []learn.Class{}
	}
	return json.Marshal(classes)
}
