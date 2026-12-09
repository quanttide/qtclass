// Package config 提供集中化环境变量配置。
package config

import (
	"os"
	"strings"
)

// Config 是服务端全部配置。
// 上游依赖只有 qtcloud-auth（身份）；内容事实源在 OSS，不依赖课程云 / 学习云，也不进代码。
type Config struct {
	Addr          string // 监听地址，默认 ":8080"
	APIBaseURL    string // API 网关基址（QTCLASS_API_BASE_URL），派生唯一上游：身份云 = <base>/qtcloud-auth
	StoreDriver   string // 报名记录存储驱动（QTCLASS_STORE_DRIVER）：file（默认）/ oss
	StorePath     string // 存储位置（QTCLASS_STORE_PATH）：file 为文件路径，oss 为桶名
	ContentDir    string // 内容目录（QTCLASS_CONTENT_DIR）：本地直读，开发与 e2e 用；为空走 OSS
	ContentBucket string // 内容桶（QTCLASS_CONTENT_BUCKET）：OSS 桶名，内容在 content/ 前缀
}

// Load 从环境变量加载配置，缺失时使用默认值。
func Load() *Config {
	return &Config{
		Addr:          getEnv("LISTEN_ADDR", ":8080"),
		APIBaseURL:    getEnv("QTCLASS_API_BASE_URL", "https://api.quanttide.com"),
		StoreDriver:   getEnv("QTCLASS_STORE_DRIVER", "file"),
		StorePath:     getEnv("QTCLASS_STORE_PATH", "enrollments.json"),
		ContentDir:    getEnv("QTCLASS_CONTENT_DIR", ""),
		ContentBucket: getEnv("QTCLASS_CONTENT_BUCKET", ""),
	}
}

// AuthBase 身份云上游基址（qtcloud-auth，本服务唯一允许的上游依赖）。
func (c *Config) AuthBase() string { return strings.TrimRight(c.APIBaseURL, "/") + "/qtcloud-auth" }

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
