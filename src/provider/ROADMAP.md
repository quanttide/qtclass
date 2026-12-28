# qtclass-provider ROADMAP

> ⚠️ **2026-12-28 方向调整：下文 `v0.6.1` 作品只读代理方案停止执行。** 复盘确认作品事实源、内容端点、CORS 与渲染范式均已在 qtcloud-learn 上线，
> qtclass lite 改为**直连学习云**（见仓根 [`../../ROADMAP.md`](../../ROADMAP.md) 与 [`../../TODO.md`](../../TODO.md)）。
> 已发 `provider/v0.6.1-alpha.1` 仅含 `internal/learn` 客户端、无路由无行为，保留为备用参考；**不发 `v0.6.1` 正式、不挂作品路由**。
> provider 现行主线仍是 `/content` v4、课程/课时、报名、支付代理与身份验签（当前线上 `v0.6.0`）；未来仅当出现服务端聚合/缓存/限流硬需求时，另立版本重启作品层。
> 下文作为原代理设计存档保留。

qtclass 数据面（`src/provider/`，Go 1.26，模块 `github.com/quanttide/qtclass-provider`）。当前正式版本 `v0.6.0`：
聚合课程云 `/qtcloud-course`（课程/课时/示例、`/content` v4）与学习云 `/qtcloud-learn`（班级、报名），
身份令牌本地 RS256 验签；**只聚合，无自有存储/侧车**。

## v0.6.1：聚合学习云作品读面（只读代理）

把学习云已上线并验收的 portfolio 能力（`qtcloud-learn` provider `v0.1.1-alpha.10`）经 qtclass 同源网关聚合给课堂 Lite。
**同款正本**是学习云的 `GET /learners/{learnerSlug}/portfolios/{workSlug}` 与其 `.../content/{path...}`，
以及全量作品列表 `GET /artifacts`（或学习云后续稳定的 `/portfolios`）；qtclass 只做 DTO 透传、缓存与错误映射，
不复制 Gitea 接入、不持有 token、不缓存作品字节。旧 `/content` v4、报名、支付代理全部保留不动。

### 做

| 项 | 对应位置 | 验收 |
|:---|:---------|:-----|
| portfolio DTO 与上游读取 | `internal/learn/client.go`（新增 `Portfolio`/`PortfolioList`/`ContentObject` 与 `ListPortfolios`/`GetPortfolio`/`GetContent`） | 能反序列化学习云 `slug/hosted_url/content_kind/entry_path/link_status/class_name/learner_slug` 字段；缺字段按可选处理 |
| 元数据 60s 缓存 + 陈旧降级 | `internal/learn/client.go` 沿用 `classes/learners` 缓存模式 | 上游 5xx/超时时若有上一份好数据则返回陈旧值并在响应/日志标注；从未成功才报错 |
| 列表/档案只读路由 | `cmd/server/main.go`：`GET /portfolios`、`GET /learners/{learnerSlug}/portfolios/{workSlug}` | 直打 FC 三路由返回 200；未知 slug 返回与学习云一致的 404 错误码（经 `mapAPIError`） |
| 内容流代理 | 新增 `internal/handler/portfolio_content.go`：`GET /learners/{l}/portfolios/{w}/content/{path...}` | 透传 `Content-Type`、`Cache-Control`、`Access-Control-Allow-Origin`；HTML/图片/JS 字节与学习云上游 `cmp` 一致；不缓冲超大文件（用 `io.Copy`/`Flush`） |
| 错误与边界 | 复用 `internal/handler/errors`/`mapAPIError` | 上游 502/504 映射为可识别的 `gitea_unavailable`/`bad_gateway`，不泄露上游 token、Gitea 地址细节 |
| 单元测试 | `internal/learn/client_test.go`、`internal/handler/*_test.go` | `go test ./...` 全绿；含 200 透传、404 映射、5xx 重试/降级、Content-Type 透传用例 |
| 网关路由（跨仓，另发令） | `categories/quanttide-platform/scripts/api-gateway/deploy.sh` 的 qtclass 段 | 新增 `/qtclass/portfolios`、`/qtclass/learners/{l}/portfolios/{w}`、`/qtclass/learners/{l}/portfolios/{w}/content/{path...}`；线上 `https://api.quanttide.com/qtclass/...` 回读 200 |

### 不做

- 不在 qtclass 接 Gitea：不引入 `GITEA_TOKEN`/`GITEA_API_BASE`，不做 tree/raw 读取与 `content-refs` 迁移——这些归学习云；
- 不缓存/落盘作品内容，不新增 OSS/桶/NAS，不做作品静态快照或 CDN 复制；
- 不做任何作品写操作（评论、点赞、提交、审核、发布）；不实现提案/发布状态机（归 devops/学习云）；
- 不改 `/content` v4 契约、不动报名/支付/钱包路由与现有鉴权中间件；
- 不做学员↔账号身份对齐（R3，依赖账号体系），本期 portfolio 全部公开只读。

### 约束

- **同款边界**：路径、查询参数、响应字段与错误码以学习云 Provider API 与 `qtcloud-learn` 线上返回为准；
  qtclass 不自行发明 `content_kind` 枚举或 slug 规则。学习云若调整契约，qtclass 以透传为主、DTO 只做最小投影。
- **超时与流式**：`internal/learn` 现有 HTTP client 为 5s 超时（适合 JSON 元数据）；内容代理使用独立的、更长超时且支持流式的 client
  （建议内容首字节/总时长与 FC 函数 `timeout` 对齐，当前 FC `timeout` 见 `manifests/terraform/variables.tf`/`fc.tf`），避免大图片被 5s 截断。
- **凭据面**：qtclass 调学习云公开端点无需 token；若未来代理需鉴权的管理端点，沿用调用方 Bearer 透传，不新增服务端长期密钥。
- **环境变量**：沿用 `QTCLASS_API_BASE_URL`（默认 `https://api.quanttide.com`）派生 `LearnBase=<base>/qtcloud-learn`，不新增必填变量；
  如新增内容代理超时变量，命名 `QTCLASS_LEARN_CONTENT_TIMEOUT` 且给默认值。
- **版本节奏**：当前为正式版线，兼容新增建议 `v0.6.1`（patch）；版本号与 tag 由用户拍板，本文件不改 `CHANGELOG.md` 版本节。
  网关路由属跨仓生产变更，未授权前只在本地/直连 FC 验收。

## v0.6.2（候选）：登录学员作品（R3，待账号对齐）

- 代理学习云按身份过滤的「我的作品」或在 qtclass 层把 `sub` → 学习云 `learner_id`/slug 映射后过滤；
- 依赖身份云与学习云账号映射落地；映射未就绪不启动，避免在 provider 硬编码学员对照表。

## 验证

```bash
cd src/provider
gofmt -l . && go vet ./... && go test ./...
# 本地起服务（公开读，无需 token）
QTCLASS_API_BASE_URL=https://api.quanttide.com go run ./cmd/server
```

本地/直连 FC 验收（`provider/v0.6.1` 部署后；网关路由未批时打 FC 直连域名）：

- `curl -sS "$QTCLASS_FC/portfolios" | head -c 400` → 200，返回学习云作品列表投影；
- `curl -sS "$QTCLASS_FC/learners/lijiehan/portfolios/lianliankan-onet"` → 200 且含 `hosted_url/content_kind`；
- `curl -sS -D - -o /tmp/w.html "$QTCLASS_FC/learners/lijiehan/portfolios/lianliankan-onet/content/index.html"` → 200、
  `content-type: text/html`，`/tmp/w.html` 与学习云上游同路径内容字节一致；
- 网关登记并部署后：`curl -sS https://api.quanttide.com/qtclass/portfolios` → 200；未登记时预期网关 404，需在 TODO 阻塞项跟踪。
