# qtclass-provider TODO

> ⚠️ **2026-12-28 方向调整：学员作品代理列车 `v0.6.1` 停止。** 作品能力直连 qtcloud-learn（学习云已提供公开 `/portfolios`、档案、内容端点与 CORS），
> qtclass lite 不再需要本 provider 的作品转发层。已发布的 `provider/v0.6.1-alpha.1`（仅 `internal/learn` 客户端 + 单测，**无 HTTP 路由、无线上行为**）
> 保留为备用参考，**不挂路由、不发 `v0.6.1-beta/rc/正式`**。本文件以下内容作为“原代理方案存档”保留；provider 现行计划以
> [`ROADMAP.md`](ROADMAP.md) 的课程/支付/身份主链为准，未来若确有服务端聚合硬需求再重启作品层并另立版本。

---

# （存档）`v0.6.1` 作品代理列车

> 配套 [`ROADMAP.md`](ROADMAP.md) 与仓根 [`../../TODO.md`](../../TODO.md)。本文件以**预发布版本**为一级组织：
> 当前只把 **`v0.6.1-alpha.1`** 写成可执行细单；后续 `alpha.N` 为候选批次（范围+验收），`beta/rc/正式` 只列晋级与发布动作。
>
> **目标正式版 `v0.6.1` 已确认**（当前线上为 `v0.6.0`）；但 `-alpha.N` 号、CHANGELOG 版本节、tag、部署/推送均需用户发令。
> 已发 alpha 不覆盖、不重打，新批次递增 `alpha.N+1`；预发布 tag 会触发真实 CI，未发令前只本地写码测试。

## 版本线

| 版本 | 性质 | 主题 | 状态 |
|:--|:--|:--|:--|
| `provider/v0.6.0` | 正式（已发布） | `/content` v4；聚合课程云+学习云+支付 | 线上基线 |
| `provider/v0.6.1-alpha.1` | 预发布·当前批 | portfolio DTO + 学习云只读客户端 + 单测 | **待开发** |
| `provider/v0.6.1-alpha.2` | 预发布·候选批 | 流式内容客户端 + HTTP 路由/透传 + handler 测试 | 候选 |
| `provider/v0.6.1-beta.1` → `rc.1` → `v0.6.1` | 晋级/正式 | 闭环验收、回归、发布 | 未开始 |
| `provider/v0.6.2`（候选列车） | 正式线候选 | 登录学员作品 / 身份映射（R3） | 依赖账号体系 |

**目标版本范围（整个 `v0.6.1` 列车）**：新增 3 条作品只读代理路由与 `internal/learn` portfolio 客户端；不改 `/content` v4、报名、支付、钱包；无自有存储、无 Gitea 凭据。
**上游依赖**：学习云 `qtcloud-learn` provider `v0.1.1-alpha.10`（已上线 `/artifacts`、`/learners/{l}/portfolios/{w}`、`.../content/{path...}`）。

---

# `provider/v0.6.1-alpha.1`：portfolio 客户端 + 单测（✅ 已发布并验证）

> 发布：tag `provider/v0.6.1-alpha.1`；Deploy Provider run `52299592074`（首次 Login to ACR 遇网络重置，`gh run rerun --failed` 后 success，Vet&Test 首跑即过）。
> 线上：`https://api.quanttide.com/qtclass/healthz` 200；本批未挂 HTTP 路由，`GET /qtclass/portfolios` 仍 404 符合预期（路由在 alpha.2）。

> 迭代上限：**只做 `internal/learn` 客户端与测试**，不挂 HTTP 路由、不改 `cmd/server`、不发版。完成判据＝下列勾选全绿 + 一次本地提交（不推送）。

## 任务

- [x] 1. 在 `internal/learn/client.go` 定义 `Portfolio` DTO，字段对齐学习云实际 JSON（snake_case tag）：
  `id / learner_id / class_id / class_name / title / note / state / slug / learner_slug / hosted_url / content_kind / entry_path / link_status`；可选字段加 `omitempty`。
  - 落地偏差：学习云当前**不下发 `learner_slug`**（学员 slug 由路由持有），故 DTO 未加该字段，避免造假数据。
- [x] 2. `ListPortfolios(ctx context.Context) ([]Portfolio, error)`：`GET /artifacts`；复用 `upstream.Client` 与 `mapAPIError`；新增独立 `portfolios []Portfolio` + `portfoliosAt` + `portfoliosOK` 缓存槽，沿用 `cacheTTL=60s`、成功缓存、失败给陈旧值。
- [x] 3. 注意 `mu sync.Mutex` 已被 `classes`/`learners` 共用：`ListPortfolios` 与 `ListClasses` 同样在持锁内发请求；不要在持有 `c.mu` 时回调其它会抢锁的方法，避免自死锁。（实现与 `ListClasses` 同构，未引入回调。）
- [x] 4. `GetPortfolio(ctx, learnerSlug, workSlug string) (Portfolio, error)`：`GET /learners/{url.PathEscape(ls)}/portfolios/{url.PathEscape(ws)}`；404 经 `mapAPIError` 透传为 `*APIError{StatusCode:404}`；本批不做缓存。
- [x] 5. （可同批）内容 URL/流式读取的**纯构造部分**：`ContentPath(learnerSlug, workSlug, relPath string) string`，对每段 `url.PathEscape` 并保留 `/`；`OpenContent` 的真正 HTTP 流式调用按计划挪到 `alpha.2`，本批不含路由层。
- [x] 6. 单测 `internal/learn/client_test.go` 新增（`httptest` 模拟学习云，不打真实网络）：
  - `ListPortfolios` 反序列化全字段 + 第二次命中缓存（上游计数=1）；
  - 上游 500 且 TTL 过期时返回陈旧列表（仿 `TestListClassesCacheAndStaleFallback`）；
  - `GetPortfolio` 200 与 404 → `errors.As(*APIError)` 且 `StatusCode=404`；
  - `ContentPath/ContentURL` 对中文/空格/`a/b` 的转义与斜杠保留。

## 批次验收（alpha.1 出口判据）

```bash
cd src/provider
gofmt -l ./internal/learn     # 无输出
go test ./internal/learn/... -count=1   # ok
```

- [x] 测试全绿且不依赖外网；`git diff` 只动 `internal/learn/client.go` 与 `client_test.go`。
- [x] 本地提交 `df087a9`（feat(learn): alpha.1 …）；**未推送、未打 tag**，发 `provider/v0.6.1-alpha.1` 需用户另发令。

---

# 后续预发布批次（候选，仅范围与验收，不提前展开细单）

## `provider/v0.6.1-alpha.2`（候选）：HTTP 透传 + 路由

- **范围**：实现 `OpenContent` 流式 client（独立长超时，`io.ReadCloser` + header + 状态码）；新增 `internal/handler/portfolio.go`（列表/档案，直接透传学习云数组/对象，不造信封）与 `portfolio_content.go`（`{path...}` + `io.Copy`，透传 `Content-Type/Cache-Control/X-Content-Type-Options/Access-Control-Allow-Origin`，同源代理显式 `Content-Disposition: inline`）；错误映射 404→`portfolio_not_found/content_not_found`、502/504→`bad_gateway/gitea_unavailable`，不泄露 token/Gitea 地址；`cmd/server/main.go` 公开只读区挂 3 条路由；补 handler 测试。
- **进入条件**：`alpha.1` 已本地验收（或已发 alpha.1）。
- **批次验收**：`gofmt -l .` 无输出、`go vet ./...`、`go test ./... -count=1` 全绿；本地 `go run ./cmd/server` 后 curl 三路由 200（命令见“Beta/验收”）。
- **发 alpha.2**：仅在用户发令时更新 CHANGELOG `[0.6.1-alpha.2]`、打 `provider/v0.6.1-alpha.2` 并推送（一条一推）。

## `provider/v0.6.1-alpha.3`（候选，按需）

- 仅当 alpha.2 联调暴露契约/流式/超时问题时启用：修 `QTCLASS_LEARN_CONTENT_TIMEOUT`、FC timeout 对齐、大文件流式、错误码口径；不新增范围。

---

# Beta → RC → 正式（晋级与发布动作）

## `provider/v0.6.1-beta.1`：闭环 + 直连 FC 验收

- [ ] 用户发令后：CHANGELOG 折叠 alpha 条目为 `## [0.6.1-beta.1] - <日期>`，打并推 `provider/v0.6.1-beta.1`，监控 deploy。
- [ ] 本地/预发验收（`QTCLASS_API_BASE_URL=https://api.quanttide.com go run ./cmd/server` 或直连 qtclass FC `http://qtclass-prod-gfsxhjdbjt.cn-hangzhou.fcapp.run`）：
  - `GET /portfolios` 200，条数 = 学习云 `/artifacts` 中带 slug 的作品数；
  - `GET /learners/lijiehan/portfolios/lianliankan-onet` 200，含 `hosted_url/content_kind`；
  - `GET .../content/index.html` 200、`content-type: text/html`，正文含 `连连看`，字节与学习云上游一致。
- **Beta 出口**：三路由闭环、`go test ./...` 全绿、无阻塞缺陷。

## `provider/v0.6.1-rc.1`：冻结 + 全量回归

- [ ] 发 `rc.1`；只修阻塞缺陷，必要时 `rc.2`。
- [ ] `gofmt -l .` 无输出、`go vet ./...`、`go test ./... -count=1`；若仓 `tests/provider-lite-e2e.sh` 覆盖 provider，跑端到端。
- [ ] 网关配套（跨仓生产，**单独授权**）：`categories/quanttide-platform/scripts/api-gateway/deploy.sh` qtclass 段登记 3 条路由（`/qtclass/portfolios`、`/qtclass/learners/{l}/portfolios/{w}`、`.../content/{path...}`）并 `DeployApi` RELEASE；多级 `{path...}` 不支持时内容走 FC 直连/独立域名。
- [ ] 网关就绪后回读 `https://api.quanttide.com/qtclass/portfolios` 200；更新 `docs/api-references/provider.md`（文档单独提交）。

## `provider/v0.6.1`：正式发布

- [ ] 用户发令：CHANGELOG 出 `## [0.6.1] - <日期>`（Added 三条作品只读代理 + portfolio 客户端；无存储/无 Gitea 凭据/不改既有契约）。
- [ ] 提交推送 `quanttide/qtclass`；打并一条一推 tag `provider/v0.6.1`，确认 deploy workflow/FC 成功。
- [ ] 发布后直连 FC 回读三路由，记录 FC request id/耗时；按 `repo-family-push` 更新 parent/根仓 submodule 指针（推送需授权）。

**版本完成判据**：G2 全量门禁绿 + `provider/v0.6.1` CI 成功 + 线上回读通过；网关可作为独立配套发布，不阻塞 provider 正式（lite 可直连学习云降级）。

---

# `provider/v0.6.2`（候选列车）：登录学员作品（R3）

- 账号方案：身份云 `sub` ↔ 学习云 `learner_id`/slug 映射，不在 provider 硬编码对照表；代理「我的作品」或按映射过滤 `ListPortfolios`；补 Bearer 透传、401/403、本人过滤测试。版本号与预发布序列待用户确认后另立 TODO。

## 已发布基线 / 明确不做

- `provider/v0.6.0`（2026-12-23）详见 [`CHANGELOG.md`](CHANGELOG.md)；历史版本不在此重复分解。
- 本列车不接 Gitea、不加 `GITEA_*` 变量、不做迁移命令；不缓存作品字节/不落盘/不新增 OSS/NAS；不做作品写操作与状态机；不改 `/content` v4、报名、支付、钱包；不重构 `internal/learn` 既有锁与缓存（只兼容扩展）。
