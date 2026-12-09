package content

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/aliyun/aliyun-oss-go-sdk/oss"
)

// Source 是内容数据的读取面：三个端点各自要的字节。
// 两个实现——ossSource 是生产事实源（OSS），dirSource 是开发与测试（本地目录直读）。
type Source interface {
	Courses() ([]byte, error) // GET /courses 的课程目录（Studio 契约）
	Cohorts() ([]byte, error)  // GET /cohorts 的班级载荷
	Content() ([]byte, error)  // GET /content 的五类装配载荷
}

// 文件名即键名：OSS 的 content/{名}、本地目录的 {名}，两边逐字节同名。
// 文件键：OSS 对象键 = 本地目录相对路径，按云分组（course/ learn/ crowd/；
// auth/ 属身份事实源，本仓无数据可放）。
// 改分组 = 改这张表 + 迁移 OSS 对象，两侧永远同名同路径。
var fileKeys = map[string]string{
	"courses":      "course/courses.json",
	"lite-courses": "course/lite-courses.json",
	"lessons":      "course/lessons.json",
	"examples":     "course/examples.json",
	"cohorts":      "learn/cohorts.json",
	"tasks":        "crowd/tasks.json",
}

// assembleFrom 按键读五份 Lite 数据再装配。
func assembleFrom(read func(string) ([]byte, error)) ([]byte, error) {
	liteCourses, err := read(fileKeys["lite-courses"])
	if err != nil {
		return nil, err
	}
	cohorts, err := read(fileKeys["cohorts"])
	if err != nil {
		return nil, err
	}
	examples, err := read(fileKeys["examples"])
	if err != nil {
		return nil, err
	}
	lessons, err := read(fileKeys["lessons"])
	if err != nil {
		return nil, err
	}
	tasks, err := read(fileKeys["tasks"])
	if err != nil {
		return nil, err
	}
	return Assemble(liteCourses, cohorts, examples, lessons, tasks)
}

// ── 本地目录（QTCLASS_CONTENT_DIR）：开发与 e2e ──

type dirSource struct{ dir string }

// NewDirSource 目录直读，每次请求读盘——改文件立刻生效，不用重启更不用重建。
// 只给开发与测试用；生产不设这个环境变量。
func NewDirSource(dir string) Source { return &dirSource{dir: dir} }

func (s *dirSource) read(key string) ([]byte, error) {
	b, err := os.ReadFile(filepath.Join(s.dir, filepath.FromSlash(key)))
	if err != nil {
		return nil, fmt.Errorf("content: 读 %s: %w", key, err)
	}
	if len(b) == 0 {
		return nil, fmt.Errorf("content: %s 是空的", key)
	}
	return b, nil
}

func (s *dirSource) Courses() ([]byte, error) { return s.read(fileKeys["courses"]) }
func (s *dirSource) Cohorts() ([]byte, error)  { return s.read(fileKeys["cohorts"]) }
func (s *dirSource) Content() ([]byte, error)  { return assembleFrom(s.read) }

// ── OSS（生产事实源，按云分组：course/ learn/ crowd/）──

const ossTTL = 60 * time.Second // 读缓存：改 OSS 后最多 60 秒生效

type ossSource struct {
	bucket *oss.Bucket
	ttl    time.Duration

	mu    sync.Mutex
	files map[string]ossFile // 键 → 最近一次成功读到的字节
}

type ossFile struct {
	data      []byte
	fetchedAt time.Time
}

// NewOSSSource 建 OSS 内容读取面。凭证与 endpoint 与报名存储同一套
// （见 internal/store/ossstore.go）：endpoint 走 QTCLASS_OSS_ENDPOINT，
// 本地用 OSS_ACCESS_KEY_ID/SECRET，FC 上由函数角色注入 ALIBABA_CLOUD_*。
func NewOSSSource(bucketName string) (Source, error) {
	if bucketName == "" {
		return nil, fmt.Errorf("content: OSS 桶名为空（QTCLASS_CONTENT_BUCKET）")
	}
	endpoint := os.Getenv("QTCLASS_OSS_ENDPOINT")
	if endpoint == "" {
		endpoint = "https://oss-cn-hangzhou.aliyuncs.com"
	}
	ak := envFirst("OSS_ACCESS_KEY_ID", "ALIBABA_CLOUD_ACCESS_KEY_ID")
	sk := envFirst("OSS_ACCESS_KEY_SECRET", "ALIBABA_CLOUD_ACCESS_KEY_SECRET")
	if ak == "" || sk == "" {
		// 启动即失败：内容读不到时页面只会白屏报错，不如起不来早暴露
		return nil, fmt.Errorf("content: OSS 凭证未配置（OSS_ACCESS_KEY_ID/SECRET 或 FC 角色注入）")
	}
	opts := []oss.ClientOption{}
	if tok := envFirst("ALIBABA_CLOUD_SECURITY_TOKEN", "ALIBABA_CLOUD_SESSION_TOKEN"); tok != "" {
		opts = append(opts, oss.SecurityToken(tok))
	}
	client, err := oss.New(endpoint, ak, sk, opts...)
	if err != nil {
		return nil, fmt.Errorf("content: 创建 OSS 客户端失败: %w", err)
	}
	bucket, err := client.Bucket(bucketName)
	if err != nil {
		return nil, fmt.Errorf("content: 获取 OSS 桶失败: %w", err)
	}
	return &ossSource{bucket: bucket, ttl: ossTTL, files: map[string]ossFile{}}, nil
}

func (s *ossSource) Courses() ([]byte, error) { return s.get(fileKeys["courses"]) }
func (s *ossSource) Cohorts() ([]byte, error)  { return s.get(fileKeys["cohorts"]) }
func (s *ossSource) Content() ([]byte, error)  { return assembleFrom(s.get) }

// get 读单个内容文件（key 即对象键，如 course/lessons.json）：TTL 内走缓存；
// 过期重取，取失败时给上一份好的（宁可旧一点也不白屏），从没读到过才报错。
func (s *ossSource) get(key string) ([]byte, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if f, ok := s.files[key]; ok && time.Since(f.fetchedAt) < s.ttl {
		return f.data, nil
	}
	data, err := s.fetch(key)
	if err != nil {
		if f, ok := s.files[key]; ok {
			return f.data, nil // 陈旧但可用
		}
		return nil, err
	}
	s.files[key] = ossFile{data: data, fetchedAt: time.Now()}
	return data, nil
}

func (s *ossSource) fetch(key string) ([]byte, error) {
	body, err := s.bucket.GetObject(key)
	if err != nil {
		return nil, fmt.Errorf("content: 读 oss://%s/%s: %w", s.bucket.BucketName, key, err)
	}
	defer body.Close()
	data, err := io.ReadAll(body)
	if err != nil {
		return nil, fmt.Errorf("content: 读 oss://%s/%s: %w", s.bucket.BucketName, key, err)
	}
	if len(data) == 0 {
		return nil, fmt.Errorf("content: oss://%s/%s 是空的", s.bucket.BucketName, key)
	}
	return data, nil
}

func envFirst(keys ...string) string {
	for _, k := range keys {
		if v := os.Getenv(k); v != "" {
			return v
		}
	}
	return ""
}
