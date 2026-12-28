# qtclass-provider TODO（作品集成列车）

> ✅ **2026-12-28 最终方向（用户拍板）：作品集成层必须做、继续完成 `v0.6.1`。** qtclass 以本 provider 作为稳定门面，
> 把学习云/Gitea 的易变实现挡在内部，对外提供跨服务可继承的 `/portfolios`、两级档案与 content 契约；lite/studio/cli/其他服务只认 qtclass 接口。
> `provider/v0.6.1-alpha.1`（客户端）、`alpha.2`（3 路由+流式，run `52306059196`）、`alpha.3`（稳定视图剔除 note，run `52307271093`）、`alpha.4`（学习云 FC 内部回源直连，run `52309795645`）、`alpha.5`（content 头去重，run `52310661073`）已发布；
> **`provider/v0.6.1-beta.1` 已发**：三路由闭环验收通过（go 全门禁绿、qtclass FC 回读与上游内容字节一致）、公网网关作品两路由已登记回读 200；下一步 `rc.1` 冻结全量回归。
> 下文按预发布版本组织；alpha/beta 完成门禁绿后默认发版回读，rc/正式、网关生产变更与 submodule 推送需用户发令。

## 版本线

| 版本 | 性质 | 主题 | 状态 |
|:--|:--|:--|:--|
| `provider/v0.6.0` | 正式（已发布） | `/content` v4；聚合课程云+学习云+支付 | 线上基线 |
| `provider/v0.6.1-alpha.1` | 预发布·已发 | portfolio DTO + 学习云只读客户端 + 单测 | run `52299592074` success |
| `provider/v0.6.1-alpha.2..5` | 预发布·已发 | 3 路由/流式（run `52306059196`）、稳定视图（run `52307271093`）、内部直连（run `52309795645`）、content 头（run `52310661073`） | 全部线上回读通过 |
| `provider/v0.6.1-beta.1` | 预发布·**已发** | 闭环验收 + 直连 FC 三路由回读 | 见下（已发布） |
| `provider/v0.6.1-rc.1` → `v0.6.1` | 晋级/正式 | 冻结回归、发布 | 未开始 |
| `provider/v0.6.2`（候选列车） | 正式线候选 | 登录学员作品 / 身份映射（R3） | 依赖账号体系 |

**目标版本范围（整个 `v0.6.1` 列车）**：新增 3 条 qtclass 稳定作品只读路由与 `internal/learn` portfolio 集成客户端（含内容流式）；不改 `/content` v4、报名、支付、钱包；无自有存储、无 Gitea 凭据。
**上游依赖**：学习云 `qtcloud-learn` provider `v0.1.1-beta.1`（公开 `/portfolios`、档案带 `learner_slug/name`、`.../content/{path...}`、CORS）；旧 `/artifacts` 作为 404 回退。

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

# `provider/v0.6.1-alpha.2`（当前批）：契约对齐 + 内容流式 + 3 条稳定路由

> 迭代上限：只做 `internal/learn` 扩展 + 作品 handler/路由 + 测试；不碰 `/content` v4、支付、报名、鉴权中间件与 terraform。
> 完成判据＝下列勾选全绿 + 全量 `go test ./...`，随后按授权发 `provider/v0.6.1-alpha.2` 并线上回读。

## 任务

- [ ] 1. **DTO 对齐 learn beta.1**：`internal/learn/client.go` 的 `Portfolio` 增加 `LearnerSlug string json:"learner_slug,omitempty"` 与 `LearnerName string json:"learner_name,omitempty"`；注释更新（beta.1 起上游公开投影自带这两个字段，旧快照/`/artifacts` 可能为空，保持可选）。
- [ ] 2. **列表优先 `/portfolios` 并回退**：`ListPortfolios(ctx, q)` 支持 `class_id`/`learner_slug`/`limit` 查询（用 `upstream.Request.Query`）；首选 `GET /portfolios`；当上游返回 404（旧 provider/网关未更新）时回退现有 `GET /artifacts`（保持 60s 缓存 + 陈旧降级；查询过滤在回退路径由 qtclass 内存执行或透传 `learner_id/class_id`）。补单测：`/portfolios` 200 命中、404 回退 `/artifacts`、查询参数拼接、缓存不被查询串击穿（可按基础列表缓存 + 内存过滤）。
- [ ] 3. **内容流式客户端 `OpenContent`**：新增独立长超时 `http.Client`（建议 `QTCLASS_LEARN_CONTENT_TIMEOUT` 默认 30s 总时长，注意与 FC 函数 timeout 对齐），方法返回 `io.ReadCloser`、上游 `http.Header`、状态码与 error；**不 `ReadAll`**，保留现有 `RawFile`/`ContentPath` 给测试与未来巡检。
- [ ] 4. **新增作品 handler**：
  - `internal/handler/portfolio.go`：`ListPortfolios`（调 learn client，输出 qtclass 稳定 DTO/数组，不造信封）、`GetPortfolio`（两级 slug；404 映射 `portfolio_not_found`/`learner_not_found`）；
  - `internal/handler/portfolio_content.go`：`Content` 取 `{path...}`（空→默认入口），`OpenContent` 后 `defer Close` + `io.Copy`；透传 `Content-Type`、`Cache-Control`、`ETag/Last-Modified`、`X-Content-Type-Options`；显式 `Content-Disposition: inline`；保留/补齐 `Access-Control-Allow-Origin: *`（与 qtclass 全局 CORS 不冲突）；上游 404→`content_not_found`，5xx/超时→`bad_gateway`/`learn_unavailable`，错误体不含上游 token/内网地址。
- [ ] 5. **注册 3 条路由**：`cmd/server/main.go` 的 `buildRouter` 公开只读区（与 `GET /content` 同区，无需鉴权）增加
  `GET /portfolios`、`GET /learners/{learnerSlug}/portfolios/{workSlug}`、`GET /learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}`；
  注意 `server.App.Handle` 与 Go 1.26 方法+模式语法，避免与现有 `/learners` 相关模式冲突（qtclass provider 此前未注册 `/learners` 只读 HTTP 路由，仅 client 内部使用，需确认不与 `/content` 通配重叠）。
- [ ] 6. **测试**：扩展 `internal/learn/client_test.go`（新字段/回退/查询）；新增 `internal/handler/portfolio_test.go` 与 `portfolio_content_test.go`（用 `httptest` 模拟学习云：列表 200、档案 404、content 流式字节一致、Content-Type/inline/CORS 头、上游 502→qtclass 错误码、`{path...}` 中文/多段）；`cmd/server/main_test.go` 若断言路由表则同步。
- [ ] 7. **文档**：`docs/api-references/provider.md` 增加 qtclass 作品稳定契约节（3 端点、DTO、错误码、与学习云字段映射、缓存/超时）；CHANGELOG 加 `[0.6.1-alpha.2]`（发版轮切版本节）。

## 批次验收（alpha.2 出口）

```bash
cd src/provider
gofmt -l .      # 无输出
go vet ./...
go test ./... -count=1
go build ./...
```

本地起服务（`QTCLASS_API_BASE`/LearnBase 指向学习云或其 FC）curl：`/portfolios` 200 含 `learner_slug/name`；档案 200；`.../content/index.html` 200 `content-type: text/html` 且 `Content-Disposition: inline`；未知 slug 为 qtclass 404 错误体。全绿后提交、一条一推 tag `provider/v0.6.1-alpha.2`，盯 Deploy Provider 并对 qtclass FC 回读。

## `provider/v0.6.1-alpha.3`（当前批）：稳定视图修复 + 网关联调阻塞记录

- [x] 稳定契约与内部 DTO 解耦：handler 新增 `portfolioView`（无 `note`、有 `url`），`List/Get` 统一映射；测试覆盖“旧 `/artifacts` 含 note 也不外泄”。
- [x] `learn.Portfolio` 补 `URL`、`Note` 改 `omitempty`；全量测试绿。
## `provider/v0.6.1-alpha.4`（当前批）：内部回源直连，解除公网网关路由耦合

- [x] 新增 `Config.LearnBase` 与 `QTCLASS_LEARN_API_BASE_URL`（覆盖优先，缺省派生 `/qtcloud-learn`）+ 单测。
- [x] Terraform `fc.tf` 注入 `QTCLASS_LEARN_API_BASE_URL=${var.learn_api_base_url}`，`variables.tf` 默认学习云 FC 直连地址；`terraform fmt` 通过。
- [x] 全量 `gofmt/vet/go test ./...` 绿；CHANGELOG 记录。
- [ ] 发布 alpha.4（CI 会 terraform apply 注入新环境变量并切镜像）后，对 qtclass FC 直连回读，**不再依赖公网网关 learn 路由**：
  - `GET /portfolios` 经 learn FC `/portfolios` 命中 beta.1 契约（条目含 `learner_slug/name`，无 `note`）；
  - `GET .../content/index.html` 经 learn FC content 流式返回 200 且 qtclass 头为 `inline`。
- [ ] **发布收尾（自行推进，非阻塞）**：在 `categories/quanttide-platform/scripts/api-gateway/deploy.sh` 的 qtclass 段登记 3 条**对外稳定路由**（`/qtclass/portfolios`、两级档案、content）并在发布窗口执行 DeployApi 回读；这是给外部服务继承的公网入口，与服务间回源解耦。

---

# Beta → RC → 正式（晋级与发布动作）

## `provider/v0.6.1-beta.1`（✅ 已发布）：闭环 + 直连 FC 验收

- [x] CHANGELOG 折叠 alpha 条目到 `## [0.6.1-beta.1] - 2026-12-28`（alpha 明细保留在「Alpha 历史」），打并推 `provider/v0.6.1-beta.1`，监控 deploy。
- [x] 线上 qtclass FC 直连验收（`http://qtclass-prod-gfsxhjdbjt.cn-hangzhou.fcapp.run`）：
  - `GET /portfolios` 200，17 条均带 `slug`、无 `note`、含 `learner_slug`；
  - `GET /learners/lijiehan/portfolios/lianliankan-onet` 200，含 `hosted_url`（学习云 FC 内容地址）与 `content_kind=html`；
  - `GET .../content/index.html` 200、`content-type: text/html`、49418 字节，与学习云上游 `cmp` 一致，正文含「连连看」。
  - 说明：FC 默认域名边缘层仍对 HTML 附加 `Content-Disposition: attachment`（provider 应用层已 `inline`，边缘覆盖无法由应用改）；lite 走 fetch+srcdoc 不受影响，平台自定义域名批次再根治。
- [x] 门禁：`gofmt -l .` 无输出、`go vet ./...`、`go test ./... -count=1` 全绿。
- [x] 网关：`qtclass-portfolios`、`qtclass-portfolio-get` 已登记到 `api-gateway/deploy.sh`（平台仓 `4fd9250`）并公网回读 200；content 多级路径走档案 `hosted_url` 直取，不登记网关。
> 发布：commit `78871aa`，tag `provider/v0.6.1-beta.1`，Deploy Provider run `52329025239` success；部署后回读 qtclass FC `/portfolios` 17 条（均带 slug、无 note）、档案 200、content 200/49418 字节与学习云上游一致；公网 `https://api.quanttide.com/qtclass/portfolios` 与 `/qtclass/learners/lijiehan/portfolios/lianliankan-onet` 均 200。
- **Beta 出口**：三路由闭环、`go test ./...` 全绿、无阻塞缺陷 ✅

## `provider/v0.6.1-rc.1`：冻结 + 全量回归

- [ ] 发 `rc.1`；只修阻塞缺陷，必要时 `rc.2`。
- [ ] `gofmt -l .` 无输出、`go vet ./...`、`go test ./... -count=1`；若仓 `tests/provider-lite-e2e.sh` 覆盖 provider，跑端到端。
- [ ] 网关配套（跨仓生产，**单独授权**）：`categories/quanttide-platform/scripts/api-gateway/deploy.sh` qtclass 段登记 3 条路由（`/qtclass/portfolios`、`/qtclass/learners/{l}/portfolios/{w}`、`.../content/{path...}`）并 `DeployApi` RELEASE；多级 `{path...}` 不支持时内容走 FC 直连/独立域名。
- [ ] 网关就绪后回读 `https://api.quanttide.com/qtclass/portfolios` 200；更新 `docs/api-references/provider.md`（文档单独提交）。

## `provider/v0.6.1`（✅ 已发布正式版，2026-12-28 用户发令跳过 RC）

- [x] 用户 2026-12-28 直接发令正式版（跳过 rc.1）：CHANGELOG 出 `## [0.6.1] - 2026-12-28`（汇总 alpha.1..5 + beta.1：三条作品只读代理 + portfolio 客户端；无存储/无 Gitea 凭据/不改既有契约）。
- [ ] 提交推送 `quanttide/qtclass`；打并一条一推 tag `provider/v0.6.1`，确认 deploy workflow/FC 成功。
- [ ] 发布后直连 FC 与公网网关回读；parent/根仓 submodule 指针按仓库发布纪律处理（指针推送需另授权）。
- 发布证据（commit/run/回读）发布后回填。
- 发布：commit `0a2e756`，tag `provider/v0.6.1`，Deploy Provider run `52340838721` success；FC `/portfolios` 200（17 条、无 note 泄漏、17 条有 slug），档案 200；网关 `https://api.quanttide.com/qtclass/portfolios` 与 `/qtclass/learners/lijiehan/portfolios/lianliankan-onet` 均 200。

**版本完成判据**：G2 全量门禁绿 + `provider/v0.6.1` CI 成功 + 线上回读通过；网关可作为独立配套发布，不阻塞 provider 正式（lite 可直连学习云降级）。

---

# `provider/v0.6.2`（候选列车）：登录学员作品（R3）

- 账号方案：身份云 `sub` ↔ 学习云 `learner_id`/slug 映射，不在 provider 硬编码对照表；代理「我的作品」或按映射过滤 `ListPortfolios`；补 Bearer 透传、401/403、本人过滤测试。版本号与预发布序列待用户确认后另立 TODO。

## 已发布基线 / 明确不做

- `provider/v0.6.0`（2026-12-23）详见 [`CHANGELOG.md`](CHANGELOG.md)；历史版本不在此重复分解。
- 本列车不接 Gitea、不加 `GITEA_*` 变量、不做迁移命令；不缓存作品字节/不落盘/不新增 OSS/NAS；不做作品写操作与状态机；不改 `/content` v4、报名、支付、钱包；不重构 `internal/learn` 既有锁与缓存（只兼容扩展）。
