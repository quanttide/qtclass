// Package learn 是 qtclass 对学习云 provider（<API_BASE>/qtcloud-learn）的最小客户端。
//
// 只覆盖 qtclass 需要的学习云接口：Class 读取与管理员写回、报名、报名列表与学习者列表。
// 传输骨架用 core 的 upstream.Client；本包只保留 DTO、错误映射与 60 秒读缓存
// （失败时给上一份好的，陈旧降级，与课程云读取策略一致）。
package learn

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/quanttide/quanttide-core-toolkit/packages/go/pkg/upstream"
)

const cacheTTL = 60 * time.Second

// Signup 是班级的报名入口展示投影。
type Signup struct {
	Label string `json:"label"`
	Href  string `json:"href"`
}

// Section 是班级的分区块展示投影（安排 / 组织 / 证明等）。
type Section struct {
	Label string   `json:"label"`
	Items []string `json:"items"`
}

// Class 是学习云班级实体：核心字段与展示投影（signup / note / sections）都在学习云，
// qtclass 原样下发，不另存副本。
type Class struct {
	ID        string    `json:"id"`
	Course    string    `json:"course"`
	Name      string    `json:"name"`
	Status    string    `json:"status"`
	Start     string    `json:"start,omitempty"`
	Quota     string    `json:"quota,omitempty"`
	Window    string    `json:"window,omitempty"`
	Apply     string    `json:"apply,omitempty"`
	Signup    *Signup   `json:"signup,omitempty"`
	Note      string    `json:"note,omitempty"`
	Sections  []Section `json:"sections,omitempty"`
	CreatedAt string    `json:"created_at,omitempty"`
	UpdatedAt string    `json:"updated_at,omitempty"`
}

// ClassPatch 是班级局部更新载荷：nil 表示不改，空串表示清空可选字段。
type ClassPatch struct {
	Course *string `json:"course,omitempty"`
	Name   *string `json:"name,omitempty"`
	Status *string `json:"status,omitempty"`
	Start  *string `json:"start,omitempty"`
	Quota  *string `json:"quota,omitempty"`
	Window *string `json:"window,omitempty"`
	Apply  *string `json:"apply,omitempty"`
}

// Enrollment 是学习云的班级报名记录。
type Enrollment struct {
	ClassID   string `json:"class_id"`
	LearnerID string `json:"learner_id"`
	Username  string `json:"username"`
	CreatedAt string `json:"created_at,omitempty"`
}

// Learner 是学习云学习者（user_id 为身份云 sub）。
type Learner struct {
	ID     string `json:"id"`
	UserID string `json:"user_id,omitempty"`
}

// Portfolio 是学习云学员作品（LearnArtifact）的只读投影，字段对齐学习云
// `/portfolios`（provider v0.1.1-beta.1 起，自带学员身份）与旧 `/artifacts`、
// `/learners/{l}/portfolios/{w}` 的公开 JSON。学员身份字段在旧契约下可能为空，保持可选。
type Portfolio struct {
	ID          string `json:"id"`
	LearnerID   string `json:"learner_id"`
	LearnerSlug string `json:"learner_slug,omitempty"`
	LearnerName string `json:"learner_name,omitempty"`
	ClassID     string `json:"class_id"`
	ClassName   string `json:"class_name,omitempty"`
	Title       string `json:"title"`
	Note        string `json:"note,omitempty"`
	State       string `json:"state"`
	URL         string `json:"url"`
	Slug        string `json:"slug,omitempty"`
	HostedURL   string `json:"hosted_url,omitempty"`
	ContentKind string `json:"content_kind,omitempty"`
	EntryPath   string `json:"entry_path,omitempty"`
	LinkStatus  string `json:"link_status,omitempty"`
}

// APIError 是学习云返回的非 2xx 响应。
type APIError struct {
	StatusCode  int
	Code        string // 响应体 error 字段
	ClassStatus string // 409 报名/迁移冲突时的当前班级状态
	Message     string
}

func (e *APIError) Error() string {
	if e.ClassStatus != "" {
		return fmt.Sprintf("learn api: HTTP %d: %s (status=%s)", e.StatusCode, e.Code, e.ClassStatus)
	}
	return fmt.Sprintf("learn api: HTTP %d: %s", e.StatusCode, e.Code)
}

// Client 是学习云 HTTP 客户端。
type Client struct {
	BaseURL string
	HTTP    *http.Client
	// ContentHTTP 用于作品内容流式读取（HTML/图片/JS/视频），超时比元数据 client 长，
	// 且响应体不被整体缓冲；调用方负责关闭返回的 Body。
	ContentHTTP *http.Client
	ttl         time.Duration
	up          *upstream.Client

	mu         sync.Mutex
	classes    []Class
	classesAt  time.Time
	classesOK  bool
	learners   []Learner
	learnersAt time.Time
	learnersOK bool

	portfolios   []Portfolio
	portfoliosAt time.Time
	portfoliosOK bool
}

// defaultContentTimeout 是内容代理的单次请求上限，与 FC 函数超时留出余量。
const defaultContentTimeout = 30 * time.Second

// New 创建学习云客户端。baseURL 为 <API_BASE>/qtcloud-learn。
func New(baseURL string) *Client {
	base := strings.TrimRight(baseURL, "/")
	httpClient := &http.Client{Timeout: 5 * time.Second}
	return &Client{
		BaseURL:     base,
		HTTP:        httpClient,
		ContentHTTP: &http.Client{Timeout: defaultContentTimeout},
		up:          upstream.New(upstream.Config{BaseURL: base, HTTP: httpClient}),
		ttl:         cacheTTL,
	}
}

// ListClasses 读取全部班级：成功缓存 60 秒，失败时给上一份好的，从未成功才报错。
func (c *Client) ListClasses(ctx context.Context) ([]Class, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.classesOK && time.Since(c.classesAt) < c.ttl {
		return c.classes, nil
	}
	var rows []Class
	if err := c.do(ctx, upstream.Request{Method: http.MethodGet, Path: "/classes"}, &rows); err != nil {
		if c.classesOK {
			return c.classes, nil
		}
		return nil, err
	}
	if rows == nil {
		rows = []Class{}
	}
	c.classes, c.classesAt, c.classesOK = rows, time.Now(), true
	return rows, nil
}

// UpdateClass 管理员局部更新班级；成功后同步本地缓存。
func (c *Client) UpdateClass(ctx context.Context, id string, patch ClassPatch, authorization string) (Class, error) {
	var out Class
	if err := c.do(ctx, upstream.Request{
		Method: http.MethodPut,
		Path:   "/classes/" + url.PathEscape(id),
		Body:   patch,
		Header: authHeader(authorization),
	}, &out); err != nil {
		return Class{}, err
	}
	c.mu.Lock()
	if c.classesOK {
		for i := range c.classes {
			if c.classes[i].ID == id {
				c.classes[i] = out
				break
			}
		}
	}
	c.mu.Unlock()
	return out, nil
}

// ListLearners 读取学习者列表（公开只读，带缓存与陈旧降级）。
func (c *Client) ListLearners(ctx context.Context) ([]Learner, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.learnersOK && time.Since(c.learnersAt) < c.ttl {
		return c.learners, nil
	}
	var rows []Learner
	if err := c.do(ctx, upstream.Request{Method: http.MethodGet, Path: "/learners"}, &rows); err != nil {
		if c.learnersOK {
			return c.learners, nil
		}
		return nil, err
	}
	if rows == nil {
		rows = []Learner{}
	}
	c.learners, c.learnersAt, c.learnersOK = rows, time.Now(), true
	return rows, nil
}

// PortfolioQuery 是 qtclass 对外 /portfolios 支持的过滤条件（空字段不过滤）。
type PortfolioQuery struct {
	ClassID     string
	LearnerSlug string
	Limit       int // <=0 表示用默认上限
}

const defaultPortfolioLimit = 100

// ListPortfolios 读取学习云全部学员作品（带 60s 缓存与陈旧降级）：
// 优先 GET /portfolios（learn beta.1 公开契约，含学员身份）；该端点 404（旧 provider）
// 时回退 GET /artifacts。与 ListClasses 共用同一把锁，模式一致。
func (c *Client) ListPortfolios(ctx context.Context) ([]Portfolio, error) {
	return c.fetchAllPortfolios(ctx)
}

// QueryPortfolios 在缓存全量作品上做过滤与 limit；不按查询串拆分缓存（作品规模小，
// 避免缓存键爆炸与回退路径不一致）。learnerSlug 在旧 /artifacts 数据上可能缺字段，
// 此时经学员目录解析为 learner_id 再过滤。
func (c *Client) QueryPortfolios(ctx context.Context, q PortfolioQuery) ([]Portfolio, error) {
	rows, err := c.fetchAllPortfolios(ctx)
	if err != nil {
		return nil, err
	}
	learnerID := ""
	if slug := strings.TrimSpace(q.LearnerSlug); slug != "" {
		// 优先用作品自带的 learner_slug 命中；否则查学员目录解析内部 id。
		direct := false
		for _, p := range rows {
			if p.LearnerSlug == slug {
				direct = true
				break
			}
		}
		if !direct {
			if learners, lerr := c.ListLearners(ctx); lerr == nil {
				for _, l := range learners {
					if effectiveLearnerSlug(l) == slug {
						learnerID = l.ID
						break
					}
				}
			}
			// 解析不到学员：返回空集（与学习云 /portfolios?learner_slug=未知 的空数组口径一致）。
			if learnerID == "" {
				return []Portfolio{}, nil
			}
		}
	}

	classID := strings.TrimSpace(q.ClassID)
	limit := q.Limit
	if limit <= 0 {
		limit = defaultPortfolioLimit
	}

	out := make([]Portfolio, 0, min(limit, len(rows)))
	for _, p := range rows {
		if classID != "" && p.ClassID != classID {
			continue
		}
		if slug := strings.TrimSpace(q.LearnerSlug); slug != "" {
			if p.LearnerSlug != slug && p.LearnerID != learnerID {
				continue
			}
		}
		out = append(out, p)
		if len(out) >= limit {
			break
		}
	}
	return out, nil
}

// effectiveLearnerSlug 取学员公开 slug：Learner DTO 目前只有 ID/UserID，
// 学习云的 slug 由其本地扩展模型派生（learner-<序号>-<slug> → 末段）。
// 这里用与学习云 EffectiveSlug 相同的派生规则做最小还原；显式 slug 字段未来加入 Learner 时优先用它。
func effectiveLearnerSlug(l Learner) string {
	return legacySlugFromID(l.ID)
}

// legacySlugFromID 从存量内部 id（learner-01-lijiehan）派生公开 slug（lijiehan）。
func legacySlugFromID(id string) string {
	parts := strings.Split(id, "-")
	if len(parts) >= 3 && parts[0] == "learner" {
		return strings.Join(parts[2:], "-")
	}
	return id
}

// fetchAllPortfolios 是带缓存/陈旧降级的全量读取，/portfolios 优先、404 回退 /artifacts。
func (c *Client) fetchAllPortfolios(ctx context.Context) ([]Portfolio, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.portfoliosOK && time.Since(c.portfoliosAt) < c.ttl {
		return c.portfolios, nil
	}
	var rows []Portfolio
	err := c.do(ctx, upstream.Request{Method: http.MethodGet, Path: "/portfolios"}, &rows)
	if err != nil {
		var apiErr *APIError
		if errors.As(err, &apiErr) && apiErr.StatusCode == http.StatusNotFound {
			// 旧学习云 provider 尚无 /portfolios：回退全量 /artifacts。
			rows = nil
			err = c.do(ctx, upstream.Request{Method: http.MethodGet, Path: "/artifacts"}, &rows)
		}
	}
	if err != nil {
		if c.portfoliosOK {
			return c.portfolios, nil
		}
		return nil, err
	}
	if rows == nil {
		rows = []Portfolio{}
	}
	c.portfolios, c.portfoliosAt, c.portfoliosOK = rows, time.Now(), true
	return rows, nil
}

// GetPortfolio 读取单件作品公开档案（GET /learners/{learnerSlug}/portfolios/{workSlug}）。
// 404 经 mapAPIError 透传；本方法不缓存（档案读取量小且需反映学习云最新托管字段）。
func (c *Client) GetPortfolio(ctx context.Context, learnerSlug, workSlug string) (Portfolio, error) {
	var row Portfolio
	path := "/learners/" + url.PathEscape(learnerSlug) + "/portfolios/" + url.PathEscape(workSlug)
	if err := c.do(ctx, upstream.Request{Method: http.MethodGet, Path: path}, &row); err != nil {
		return Portfolio{}, err
	}
	return row, nil
}

// ContentPath 构造作品内容端点相对路径并逐段转义，保留分隔斜杠：
// /learners/{learnerSlug}/portfolios/{workSlug}/content/{relPath...}。
// relPath 可为多段（如 assets/logo.svg），空段按 index.html 由上游默认处理。
func ContentPath(learnerSlug, workSlug, relPath string) string {
	parts := []string{"learners", url.PathEscape(learnerSlug), "portfolios", url.PathEscape(workSlug), "content"}
	clean := strings.Trim(relPath, "/")
	if clean != "" {
		for _, seg := range strings.Split(clean, "/") {
			if seg == "" || seg == "." {
				continue
			}
			parts = append(parts, url.PathEscape(seg))
		}
	}
	return "/" + strings.Join(parts, "/")
}

// OpenContent 流式打开作品内容：GET 学习云 content 端点（路径由 ContentPath 构造），
// 返回响应体（调用方必须 Close）、上游响应头与状态码。使用独立长超时 client，不缓冲整体内容，
// 供 handler 用 io.Copy 透传大图片/JS/视频。非 2xx 也把响应原样返回，由调用方决定透传还是映射错误。
func (c *Client) OpenContent(ctx context.Context, contentPath string) (io.ReadCloser, http.Header, int, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.BaseURL+contentPath, nil)
	if err != nil {
		return nil, nil, http.StatusInternalServerError, err
	}
	resp, err := c.ContentHTTP.Do(req)
	if err != nil {
		return nil, nil, http.StatusBadGateway, err
	}
	return resp.Body, resp.Header, resp.StatusCode, nil
}

type enrollEnvelope struct {
	Enrollment Enrollment `json:"enrollment"`
	Created    bool       `json:"created"`
}

// Enroll 代理当前登录学员报名；authorization 为调用方 Bearer。
func (c *Client) Enroll(ctx context.Context, classID, authorization string) (Enrollment, bool, error) {
	var env enrollEnvelope
	if err := c.do(ctx, upstream.Request{
		Method: http.MethodPost,
		Path:   "/classes/" + url.PathEscape(classID) + "/enrollments",
		Header: authHeader(authorization),
	}, &env); err != nil {
		return Enrollment{}, false, err
	}
	return env.Enrollment, env.Created, nil
}

type enrollmentList struct {
	Enrollments []Enrollment   `json:"enrollments"`
	Counts      map[string]int `json:"counts"`
}

// ListMyEnrollments 读取当前登录学员自己的报名。
func (c *Client) ListMyEnrollments(ctx context.Context, authorization string) ([]Enrollment, error) {
	var resp enrollmentList
	if err := c.do(ctx, upstream.Request{
		Method: http.MethodGet,
		Path:   "/enrollments",
		Header: authHeader(authorization),
	}, &resp); err != nil {
		return nil, err
	}
	if resp.Enrollments == nil {
		resp.Enrollments = []Enrollment{}
	}
	return resp.Enrollments, nil
}

// AdminListEnrollments 管理员按班级（classID 可为空）读取名单与各班计数。
func (c *Client) AdminListEnrollments(ctx context.Context, classID, authorization string) ([]Enrollment, map[string]int, error) {
	var query url.Values
	if classID != "" {
		query = url.Values{"class_id": {classID}}
	}
	var resp enrollmentList
	if err := c.do(ctx, upstream.Request{
		Method: http.MethodGet,
		Path:   "/enrollments",
		Query:  query,
		Header: authHeader(authorization),
	}, &resp); err != nil {
		return nil, nil, err
	}
	if resp.Enrollments == nil {
		resp.Enrollments = []Enrollment{}
	}
	if resp.Counts == nil {
		resp.Counts = map[string]int{}
	}
	return resp.Enrollments, resp.Counts, nil
}

func authHeader(authorization string) http.Header {
	if authorization == "" {
		return nil
	}
	return http.Header{"Authorization": {authorization}}
}

func (c *Client) do(ctx context.Context, req upstream.Request, out any) error {
	if err := c.up.DoJSON(ctx, req, out); err != nil {
		return mapAPIError(err)
	}
	return nil
}

// mapAPIError 把 core upstream.APIError 转成学习云口径：
// 保留 error 字段作 Code，并取响应体里的 status 作 ClassStatus。
func mapAPIError(err error) error {
	var upErr *upstream.APIError
	if !errors.As(err, &upErr) {
		return err
	}
	e := &APIError{StatusCode: upErr.StatusCode, Code: upErr.Code}
	var payload struct {
		Error  string `json:"error"`
		Status string `json:"status"`
	}
	if json.Unmarshal(upErr.Body, &payload) == nil {
		if payload.Error != "" {
			e.Code = payload.Error
		}
		e.ClassStatus = payload.Status
	}
	if e.Code == "" {
		e.Code = strings.TrimSpace(string(upErr.Body))
	}
	e.Message = e.Code
	return e
}
