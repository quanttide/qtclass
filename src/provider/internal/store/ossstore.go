package store

// oss 驱动：一条报名一个对象，键 learn/enrollments/{班}/{sub}（报名属学习侧，进 learn/ 组）。
//
// 为什么是记录级对象而不是整份列表 JSON：报名高峰是「一人一条、互不相干」，
// 整份 JSON 每次都要读全量再写全量，两个实例并发写必然丢一条；记录级键
// 同人同班永远同一个对象，天然幂等，也没有读改写。
//
// 凭证与 endpoint（对齐 qtcloud-secret 的 OSS 接入方式）：
//   - endpoint：QTCLASS_OSS_ENDPOINT，缺省 https://oss-cn-hangzhou.aliyuncs.com
//   - 凭证：本地 OSS_ACCESS_KEY_ID/SECRET；FC 上由函数角色注入
//     ALIBABA_CLOUD_ACCESS_KEY_ID/SECRET 与 ALIBABA_CLOUD_SECURITY_TOKEN
//     （SESSION_TOKEN 为别名，同样接受）

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"strings"
	"time"

	"github.com/aliyun/aliyun-oss-go-sdk/oss"
)

// enrollPrefix 报名对象的键前缀（learn/ 组）；列表类读取都从它出发。
const enrollPrefix = "learn/enrollments/"

type ossStore struct {
	bucket *oss.Bucket
}

func newOSSStore(bucketName string) (Store, error) {
	if bucketName == "" {
		return nil, fmt.Errorf("store: oss 桶名为空（Config.Path 需给桶名）")
	}
	endpoint := firstEnv("QTCLASS_OSS_ENDPOINT", "https://oss-cn-hangzhou.aliyuncs.com")
	ak := firstEnv("OSS_ACCESS_KEY_ID", "ALIBABA_CLOUD_ACCESS_KEY_ID")
	sk := firstEnv("OSS_ACCESS_KEY_SECRET", "ALIBABA_CLOUD_ACCESS_KEY_SECRET")
	if ak == "" || sk == "" {
		// 启动即失败：宁可起不来，也不要带病上线后每条报名都 403
		return nil, fmt.Errorf("store: OSS 凭证未配置（OSS_ACCESS_KEY_ID/SECRET 或 FC 角色注入）")
	}
	opts := []oss.ClientOption{}
	if tok := firstEnv("ALIBABA_CLOUD_SECURITY_TOKEN", "ALIBABA_CLOUD_SESSION_TOKEN"); tok != "" {
		opts = append(opts, oss.SecurityToken(tok))
	}
	client, err := oss.New(endpoint, ak, sk, opts...)
	if err != nil {
		return nil, fmt.Errorf("创建 OSS 客户端失败: %w", err)
	}
	bucket, err := client.Bucket(bucketName)
	if err != nil {
		return nil, fmt.Errorf("获取 OSS 桶失败: %w", err)
	}
	return &ossStore{bucket: bucket}, nil
}

// objectKey 记录级对象键：learn/enrollments/{班}/{sub}。
// 键里出现 / 会错位成别的层级，所以班号与 sub 都要拦。
func objectKey(cohortID, subject string) (string, error) {
	if cohortID == "" || subject == "" {
		return "", fmt.Errorf("store: 班号与 sub 都不能为空")
	}
	if strings.Contains(cohortID, "/") || strings.Contains(subject, "/") {
		return "", fmt.Errorf("store: 班号或 sub 不能含 /")
	}
	return enrollPrefix + cohortID + "/" + subject, nil
}

// parseKey 从键还原班号与 sub（列表只拿键、不读对象体，靠它数数与筛选）。
func parseKey(key string) (cohortID, subject string, ok bool) {
	rest, found := strings.CutPrefix(key, enrollPrefix)
	if !found {
		return "", "", false
	}
	cohortID, subject, found = strings.Cut(rest, "/")
	if !found || cohortID == "" || subject == "" || strings.Contains(subject, "/") {
		return "", "", false
	}
	return cohortID, subject, true
}

func (s *ossStore) Enroll(e Enrollment) (Enrollment, bool, error) {
	key, err := objectKey(e.CohortID, e.Subject)
	if err != nil {
		return Enrollment{}, false, err
	}

	existing, found, err := s.getOne(key)
	if err != nil {
		return Enrollment{}, false, err
	}
	if found {
		return existing, false, nil
	}

	if e.CreatedAt.IsZero() {
		e.CreatedAt = time.Now().UTC()
	}
	data, err := json.Marshal(e)
	if err != nil {
		return Enrollment{}, false, fmt.Errorf("marshal enrollment: %w", err)
	}
	if err := s.bucket.PutObject(key, bytes.NewReader(data)); err != nil {
		return Enrollment{}, false, fmt.Errorf("put enrollment: %w", err)
	}
	// 并发同键：两个实例可能各 Put 一次，但键与内容一致，账上仍是一条
	return e, true, nil
}

func (s *ossStore) All(cohortID string) ([]Enrollment, error) {
	prefix := enrollPrefix
	if cohortID != "" {
		key, err := objectKey(cohortID, "") // 空 sub 得到 "learn/enrollments/{班}/" 前缀
		if err == nil {
			prefix = key
		}
	}
	keys, err := s.listKeys(prefix)
	if err != nil {
		return nil, err
	}
	rows, err := s.getMany(keys)
	if err != nil {
		return nil, err
	}
	sortByCreatedAt(rows)
	return rows, nil
}

func (s *ossStore) Counts() (map[string]int, error) {
	// 只数键，不读对象体
	keys, err := s.listKeys(enrollPrefix)
	if err != nil {
		return nil, err
	}
	counts := make(map[string]int)
	for _, key := range keys {
		if cohortID, _, ok := parseKey(key); ok {
			counts[cohortID]++
		}
	}
	return counts, nil
}

func (s *ossStore) BySubject(subject string) ([]Enrollment, error) {
	if subject == "" {
		return []Enrollment{}, nil
	}
	keys, err := s.listKeys(enrollPrefix)
	if err != nil {
		return nil, err
	}
	rows, err := s.getMany(keys)
	if err != nil {
		return nil, err
	}
	filtered := make([]Enrollment, 0, len(rows))
	for _, row := range rows {
		if row.Subject == subject {
			filtered = append(filtered, row)
		}
	}
	sortByCreatedAt(filtered)
	return filtered, nil
}

// getOne 读单条；对象不存在返回 found=false，不是错误。
func (s *ossStore) getOne(key string) (Enrollment, bool, error) {
	body, err := s.bucket.GetObject(key)
	if err != nil {
		if isNotFound(err) {
			return Enrollment{}, false, nil
		}
		return Enrollment{}, false, fmt.Errorf("get enrollment: %w", err)
	}
	defer body.Close()
	data, err := io.ReadAll(body)
	if err != nil {
		return Enrollment{}, false, fmt.Errorf("read enrollment: %w", err)
	}
	var row Enrollment
	if err := json.Unmarshal(data, &row); err != nil {
		return Enrollment{}, false, fmt.Errorf("parse enrollment %s: %w", key, err)
	}
	return row, true, nil
}

// getMany 按键逐条读。任何一条坏数据都整体报错——宁可 500 也不给半份名单。
func (s *ossStore) getMany(keys []string) ([]Enrollment, error) {
	rows := make([]Enrollment, 0, len(keys))
	for _, key := range keys {
		row, found, err := s.getOne(key)
		if err != nil {
			return nil, err
		}
		if found {
			rows = append(rows, row)
		}
	}
	return rows, nil
}

// listKeys 分页列键，只取键与元数据，不读对象体。
func (s *ossStore) listKeys(prefix string) ([]string, error) {
	var keys []string
	marker := ""
	for {
		resp, err := s.bucket.ListObjects(oss.Prefix(prefix), oss.Marker(marker), oss.MaxKeys(1000))
		if err != nil {
			return nil, fmt.Errorf("list enrollments: %w", err)
		}
		for _, obj := range resp.Objects {
			keys = append(keys, obj.Key)
		}
		if !resp.IsTruncated {
			break
		}
		marker = resp.NextMarker
	}
	return keys, nil
}

func firstEnv(keys ...string) string {
	for _, k := range keys {
		if v := os.Getenv(k); v != "" {
			return v
		}
	}
	return ""
}

func isNotFound(err error) bool {
	if ossErr, ok := err.(oss.ServiceError); ok {
		return ossErr.StatusCode == 404
	}
	return false
}
