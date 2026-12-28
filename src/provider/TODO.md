# qtclass-provider TODO（按发布版本分解）

> 配套 [`ROADMAP.md`](ROADMAP.md) 与仓根 [`../../TODO.md`](../../TODO.md)。本文件以**发布版本**为一级组织：
> 每个版本段 = 发布范围 + 按实现顺序分解的任务 + 发布门禁 + 发版/回读动作。
> 版本号 **`v0.6.1` 已经用户确认**；但在用户发令前不改 CHANGELOG 版本节、不打 tag、不部署。

## 版本线

| 发布版本 | 主题 | 状态 |
|:--|:--|:--|
| `provider/v0.6.0` | `/content` v4 学年模型；聚合课程云 + 学习云 + 支付代理 | 已发布（线上基线） |
| **`provider/v0.6.1`** | 聚合学习云**学员作品读面**（列表 / 档案 / 内容只读代理） | **当前待开发 → 测试 → 待授权发布** |
| `provider/v0.6.2`（候选） | 登录学员作品 / 身份映射（R3） | 候选，依赖账号体系 |

---

# `provider/v0.6.1`：作品读面聚合（兼容 patch）

**发布范围**：新增 3 条只读路由与 `internal/learn` portfolio 客户端；不改 `/content` v4、报名、支付、钱包；无自有存储、无 Gitea 凭据。
**上游依赖**：学习云 `qtcloud-learn` provider `v0.1.1-alpha.10`（已上线：`/artifacts`、`/learners/{l}/portfolios/{w}`、`.../content/{path...}`）。
**对应 lite 版本**：`lite/v0.7.3`（可与本版本同批发布，也可先直连学习云降级）。

## 阶段 1 · 客户端层（可独立单测）

- [ ] 1.1 `internal/learn/client.go` 定义 `Portfolio` DTO，字段对齐学习云 JSON：`id/learner_id/class_id/class_name/title/note/state/slug/learner_slug/hosted_url/content_kind/entry_path/link_status`；可选字段加 `omitempty`。
- [ ] 1.2 `ListPortfolios(ctx)` → `GET /artifacts`；新增独立 `portfolios` 缓存槽，沿用 60s TTL、陈旧降级与 `mapAPIError`；注意与 `classes/learners` 共用 `mu` 的加锁顺序。
- [ ] 1.3 `GetPortfolio(ctx, learnerSlug, workSlug)` → `GET /learners/{ls}/portfolios/{ws}`；404 透传为 `APIError{StatusCode:404}`。
- [ ] 1.4 新增 `OpenContent(ctx, learnerSlug, workSlug, relPath)`：构造 `.../content/{path}`，返回 `io.ReadCloser`、`http.Header`、状态码；使用独立 HTTP client（避免现有 5s JSON client 截断大文件），超时由调用方 `ctx` 或 `QTCLASS_LEARN_CONTENT_TIMEOUT` 控制；每段 `url.PathEscape` 并保留 `/`。
- [ ] 1.5 单测 `internal/learn/client_test.go`：`httptest` 覆盖列表反序列化、404 映射、5xx 陈旧缓存命中、内容 URL 转义与流式 body。

**阶段门禁 G1**：`go test ./internal/learn/...` 全绿，测试不依赖真实网络。

## 阶段 2 · HTTP 路由与内容透传（依赖阶段 1）

- [ ] 2.1 `internal/handler/portfolio.go`：`ListPortfolios` 与 `GetPortfolio`；**直接透传学习云数组/对象**，不再造响应信封。
- [ ] 2.2 `internal/handler/portfolio_content.go`：解析 `{learnerSlug}`、`{workSlug}`、`{path...}`（Go `PathValue`），用 `io.Copy` 流式回写。
- [ ] 2.3 透传 `Content-Type`、`Cache-Control`、`X-Content-Type-Options`、`Access-Control-Allow-Origin: *`；经 qtclass 同源代理时显式 `Content-Disposition: inline`，避免附件下载。
- [ ] 2.4 错误映射：上游 404 → `portfolio_not_found` / `content_not_found`；502/504 → `bad_gateway` / `gitea_unavailable`；不泄露学习云 token、Gitea 地址或内部字段。
- [ ] 2.5 `cmd/server/main.go` 在公开只读区挂三条路由：`GET /portfolios`、`GET /learners/{learnerSlug}/portfolios/{workSlug}`、`GET /learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}`；不挂鉴权中间件，确认与 `/learn/quote` 不冲突。
- [ ] 2.6 handler 测试 `internal/handler/portfolio_test.go`：200 列表/档案、404、内容字节与 Content-Type 透传、上游 5xx 回 502/504。

**阶段门禁 G2（发布前必须全绿）**：

```bash
cd src/provider
gofmt -l .          # 无输出
go vet ./...
go test ./... -count=1
```

## 阶段 3 · 本地与直连 FC 验收（不发版也可执行）

- [ ] 3.1 `QTCLASS_API_BASE_URL=https://api.quanttide.com go run ./cmd/server` 本地起服务。
- [ ] 3.2 `GET /portfolios` → 200，条数 = 学习云 `/artifacts` 中带 slug 的作品数。
- [ ] 3.3 `GET /learners/lijiehan/portfolios/lianliankan-onet` → 200，含 `hosted_url` 与 `content_kind`。
- [ ] 3.4 `GET .../content/index.html` → 200、`content-type: text/html`，正文含 `连连看`，字节与学习云上游一致。
- [ ] 3.5 代码按 qtclass 仓 CONTRIBUTING 规范提交（`quanttide/qtclass` 是独立 GitHub 仓；当前工作副本位于 parent 仓 submodule）。

## 阶段 4 · 发布（**需用户一次授权**，严格按序）

- [ ] 4.1 `src/provider/CHANGELOG.md` 新增 `## [0.6.1] - <日期>`：Added 三条作品只读代理路由 + portfolio 客户端；说明无存储、无 Gitea 凭据、不改变既有契约。
- [ ] 4.2 提交 CHANGELOG 与代码，推送到 `quanttide/qtclass` 对应分支。
- [ ] 4.3 打并推送 tag `provider/v0.6.1`，触发 `.github/workflows/deploy-provider.yml`；若该 workflow 不覆盖 provider，则按 `quanttide-fc-deploy` 部署到 `qtclass-prod` FC。
- [ ] 4.4 监控 CI/部署 run 成功，记录镜像 tag、FC 版本与发布时间。

## 阶段 5 · 发布后回读与网关配套

- [ ] 5.1 直连 qtclass FC（`http://qtclass-prod-gfsxhjdbjt.cn-hangzhou.fcapp.run`）回读阶段 3 的三条路由全部 200，记录耗时与 FC request id。
- [ ] 5.2 **网关配套（跨仓生产变更，需单独授权）**：在 `categories/quanttide-platform/scripts/api-gateway/deploy.sh` qtclass 段追加并部署：
  - `qtclass-portfolios|GET|/qtclass/portfolios|/portfolios|$QTCLASS_FC`
  - `qtclass-portfolio-get|GET|/qtclass/learners/{learnerSlug}/portfolios/{workSlug}|/learners/{learnerSlug}/portfolios/{workSlug}|$QTCLASS_FC`
  - `qtclass-portfolio-content|GET|/qtclass/learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}|/learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}|$QTCLASS_FC`
  - 若网关多级 `{path...}` 不支持，内容路由走 FC 直连/独立域名，网关只登记档案 JSON。
- [ ] 5.3 网关部署后回读 `https://api.quanttide.com/qtclass/portfolios` 与一条内容路由 200；更新 `docs/api-references/provider.md`（文档单独提交）。

**版本完成判据**：G2 全绿 + `provider/v0.6.1` tag/CI 成功 + 5.1 直连回读通过。网关 5.2 是独立配套发布，不阻塞本版本发版（lite 可先直连学习云）。

---

# `provider/v0.6.2`（候选）：登录学员作品（R3）

- [ ] 账号方案：身份云 `sub` ↔ 学习云 `learner_id`/slug 映射；不在 provider 硬编码学员对照表。
- [ ] 代理「我的作品」或在 qtclass 层按映射过滤 `ListPortfolios`。
- [ ] 补 Bearer 透传、401/403、本人作品过滤测试。
- [ ] 发布门禁同 G2；版本号 `v0.6.2` 需用户再次确认，发版步骤复制阶段 4–5。

---

## 已发布基线

- `provider/v0.6.0`（2026-12-23）：详见 [`CHANGELOG.md`](CHANGELOG.md)；历史版本任务不在本 TODO 重复分解。

## 本版本明确不做

- 不接 Gitea、不加 `GITEA_*` 环境变量、不做迁移命令；不缓存作品字节、不落盘、不新增 OSS/NAS。
- 不做作品写操作（评论/点赞/提交/审核/发布）；不实现提案状态机。
- 不改 `/content` v4、报名、支付、钱包；不重构 `internal/learn` 既有锁与缓存，只做兼容扩展。
