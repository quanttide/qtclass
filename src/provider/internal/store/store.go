// Package store 承载报名记录的存储：单一写入点，驱动可换。
//
// 两种驱动（Config{Driver, Path} 对齐 qtdata 惯例）：
//   - "file": 本地 JSON 文件（开发与测试；生产不用——FC 容器 /tmp 随实例回收即失）
//   - "oss":  阿里云 OSS 记录级对象 learn/enrollments/{班}/{sub}（生产；数据在容器外）
//
// 记录以身份云 sub 为主键之一，不存账号密码一类的凭据。
package store

import (
	"fmt"
	"strings"
	"time"
)

// Enrollment 一条报名记录：谁（身份云 sub / 用户名）、报了哪个班、什么时候。
type Enrollment struct {
	Subject   string    `json:"subject"`
	Username  string    `json:"username"`
	CohortID  string    `json:"cohortId"`
	CreatedAt time.Time `json:"createdAt"`
}

// Store 报名记录的读写契约。并发安全。
//
// 读方法返回 error：对象存储会失联，「0 条报名」和「读不到」必须能区分，
// 后台拿错空列表比报错更糟。
type Store interface {
	// Enroll 记一条报名。同一人同一班重复提交返回既有记录，created=false。
	Enroll(e Enrollment) (Enrollment, bool, error)

	// All 全部报名，按报名先后；cohortID 非空时只取该班。
	All(cohortID string) ([]Enrollment, error)

	// Counts 各班报名数（班级 id → 条数），用于后台一眼看班里的量。
	Counts() (map[string]int, error)

	// BySubject 某人的全部报名，按报名先后。
	BySubject(subject string) ([]Enrollment, error)
}

// Config 是存储驱动的配置。
type Config struct {
	// Driver 指定存储驱动: "file" 或 "oss"
	Driver string `json:"driver"`

	// Path 是存储位置:
	//   - file 驱动: 本地 JSON 文件路径
	//   - oss  驱动: 桶名（endpoint 与凭证走环境变量，见 ossstore.go）
	Path string `json:"path"`
}

// New 根据配置创建对应的 Store 实现。
func New(cfg Config) (Store, error) {
	switch strings.ToLower(cfg.Driver) {
	case "file", "":
		return newFileStore(cfg.Path)
	case "oss":
		return newOSSStore(cfg.Path)
	default:
		return nil, fmt.Errorf("unknown store driver: %q", cfg.Driver)
	}
}
