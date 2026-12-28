# qtclass-provider TODO（执行任务单）

> 配套 [`ROADMAP.md`](ROADMAP.md) 与仓根 [`../../TODO.md`](../../TODO.md)。本单只细化当前建议版 **`v0.6.1`** 的可派发任务；
> 版本号/tag/部署/网关由用户拍板，**未发令前不改 `internal/version`（如有）/CHANGELOG 版本字段、不打 `provider/v0.6.1` tag**。
> 一次只派一个可独立验收的勾选组；跨仓网关变更单列阻塞。

## 当前基线

- 代码：`cmd/server/main.go` 已挂 `/courses /cohorts /content /healthz` 与报名/支付路由；`internal/learn/client.go` 已聚合班级/报名/学习者（60s 缓存）。
- 学习云上游已就绪：`GET /artifacts`、`GET /learners/{slug}/portfolios/{work}`、`GET /learners/{slug}/portfolios/{work}/content/{path...}`（provider `v0.1.1-alpha.10`）。
- 本地闸门：`cd src/provider && gofmt -l . && go vet ./... && go test ./...`（当前全绿）。

---

## 组 A：portfolio DTO + 上游只读客户端（先做，可独立单测）

- [ ] A1 在 `internal/learn/client.go` 定义最小 DTO：`Portfolio`（`id/learner_id/class_id/class_name/title/note/state/slug/hosted_url/content_kind/entry_path/link_status/learner_slug`，字段均按学习云实际 JSON 对齐，可选字段加 `omitempty`）、`PortfolioList`。
- [ ] A2 新增 `ListPortfolios(ctx)`：`GET /artifacts`（学习云现有全量作品），沿用 `upstream.Client` 与 `mapAPIError`；加独立 `portfolios` 缓存槽 + 60s TTL + 陈旧降级（与 `classes` 同款，注意 `mu` 已被班级/学习者共用，别造成锁顺序问题）。
- [ ] A3 新增 `GetPortfolio(ctx, learnerSlug, workSlug)`：`GET /learners/{ls}/portfolios/{ws}`，不缓存或短缓存；404 透传为 `APIError{StatusCode:404}`。
- [ ] A4 新增内容上游 URL 构造 `ContentURL(learnerSlug, workSlug, relPath)` 与**流式** `OpenContent(ctx, ...)`：返回 `io.ReadCloser`、`http.Header`、状态码；使用独立 `http.Client{Timeout:0}` + 调用方 `ctx`（避免大文件被 5s 截断），或新增 `QTCLASS_LEARN_CONTENT_TIMEOUT`（默认与 FC timeout 对齐）。
- [ ] A5 单测 `internal/learn/client_test.go`：用 `httptest` 模拟学习云，覆盖列表反序列化、404、5xx 陈旧缓存命中、内容 URL 转义（`url.PathEscape` 每段，保留 `/`）。
- **验收**：`go test ./internal/learn/...` 全绿；不发起真实网络也能跑。

## 组 B：HTTP 路由与内容透传（依赖 A）

- [ ] B1 `internal/handler/` 新增 `portfolio.go`：`ListPortfolios`（写 `{items:[...]}` 或直接数组——**以与 lite 约定一致为准**，建议直接透传学习云数组，避免再造信封）、`GetPortfolio`。
- [ ] B2 新增 `portfolio_content.go`：`Content` handler 解析 `{learnerSlug}` `{workSlug}` `{path...}`（Go 1.22+ `PathValue("path")`，参考学习云 `artifact_content.go` 的清洗思路，但**只做代理所需的路径段转义，不做 Gitea 路径安全判定**——安全边界在学习云）。
- [ ] B3 透传响应：`Content-Type`、`Cache-Control`、`X-Content-Type-Options`、`Access-Control-Allow-Origin: *`（公开只读）；用 `io.Copy` 流式回写并处理上游错误状态；**不要**设置/覆盖 `Content-Disposition`（学习云/FC 默认域名会加 attachment，但经 qtclass 网关同源代理时由 qtclass 响应决定，必要时显式 `inline`）。
- [ ] B4 `cmd/server/main.go` 挂三条路由（方法+路径），放在公开只读区（`/courses` 附近），不挂鉴权中间件；确认与既有 `/learn/quote` 等不冲突。
- [ ] B5 handler 测试 `internal/handler/portfolio_test.go`：mock learn client，覆盖 200 列表/档案、404 `content_not_found`/`portfolio_not_found` 映射、内容字节与 Content-Type 透传、上游 502 回 502/504 且不泄露 token。
- **验收**：`go vet ./... && go test ./...` 全绿；本地 `go run ./cmd/server` 后 curl 三路由（组 C 的命令）。

## 组 C：本地/直连 FC 验收与发版（代码绿后，发版需授权）

- [ ] C1 本地起服务（`QTCLASS_API_BASE_URL=https://api.quanttide.com`），curl：
  - `GET /portfolios` 200 且条数=学习云 `/artifacts` 中带 slug 的作品数；
  - `GET /learners/lijiehan/portfolios/lianliankan-onet` 200，含 `hosted_url`；
  - `GET /learners/lijiehan/portfolios/lianliankan-onet/content/index.html` 200，`content-type: text/html`，正文含 `连连看`。
- [ ] C2 `gofmt -l .` 无输出；`go test ./... -count=1` 全绿；`go vet ./...` 干净。
- [ ] C3 提交到 qtclass 仓 `src/provider`（子模块形态：qtclass 是独立 GitHub 仓 `quanttide/qtclass`，`.git` 为 parent 仓 submodule gitdir；按该仓 CONTRIBUTING 的分支/提交规范）。
- [ ] C4 **待用户发令**：定版 `v0.6.1`、更新 `src/provider/CHANGELOG.md`、打 `provider/v0.6.1` tag、走 `.github/workflows/deploy-provider.yml`（若存在；否则按 `quanttide-fc-deploy`）部署。
- [ ] C5 部署后直连 qtclass FC 域名回读三路由；记录 FC request id 与耗时。

## 组 D：API 网关路由（跨仓，阻塞于用户授权）

- [ ] D1 在 `~/repos/quanttide/categories/quanttide-platform/scripts/api-gateway/deploy.sh` 的 **qtclass 段**（约 302–327 行）追加：
  - `qtclass-portfolios|GET|/qtclass/portfolios|/portfolios|$QTCLASS_FC`
  - `qtclass-portfolio-get|GET|/qtclass/learners/{learnerSlug}/portfolios/{workSlug}|/learners/{learnerSlug}/portfolios/{workSlug}|$QTCLASS_FC`
  - `qtclass-portfolio-content|GET|/qtclass/learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}|/learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}|$QTCLASS_FC`
  - 注意阿里云网关 `{path...}` 通配与 `{param}` 的实际支持；若多级通配不支持，按学习云同款做法让内容走 FC 直连/独立域名，网关只登记档案 JSON 路由。
- [ ] D2 跑该脚本的网关登记/部署（**生产变更，需另发令**），`aliyun cloudapi DeployApi` 到 RELEASE。
- [ ] D3 线上回读 `https://api.quanttide.com/qtclass/portfolios` 与一条内容路由 200；更新 `docs/api-references/provider.md`（另起文档提交）。

## 明确不做（本版）

- 不接 Gitea、不加 Gitea 环境变量、不做迁移命令；不缓存作品字节/不落盘；不做写操作；不做账号映射（R3）。
- 不修改 `/content` v4、报名、支付、钱包既有行为；不顺手重构 `internal/learn` 的锁与缓存（只做兼容扩展）。
