# qtclass TODO

> 本文件写正式版与预发布版待办，执行顺序由主 scope 统一协调：provider → lite → docs；R3「我的作品」排在其后；studio、site、cli 的下一正式版范围与版本号待用户确定。
> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版规划）与 [`STATUS.md`](STATUS.md)（现状）。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag、跨仓网关生产变更、terraform apply、生产数据迁移、parent/root submodule 指针推送需用户单独发令。

## 正式版（按主 scope 执行顺序）

### 1. provider（下一版版本号待用户确定）

- [ ] 等学习云提供班级作业清单与作品所属作业的数据；未提供前不在 provider 构造假数据。
- [ ] 接入学习云作业与作业作品归属：补客户端类型、读取、缓存/错误映射与测试。
- [ ] 对外提供稳定只读接口：班级作业列表与按作业读取作品；作品带作业与班级归属。
- [ ] 保持现有 `/portfolios`、`/learners/...`、`/content` v4、报名、支付、钱包与身份接口不破坏。
- [ ] 不做：不持作品数据、不接 Gitea token、不缓存作品字节、不做作品写操作。
- [ ] 正式版 tag 与 GitHub Release 需用户发令；发布后回读 qtclass FC 与公网网关。

### 2. lite（下一版版本号待用户确定）

- [ ] 等 provider 的作业与作品归属稳定接口可用；未就绪前不在 lite 用全站作品拼作业。
- [ ] 学习 Tab `/learning`：只列“我的班”，移除“学员作品”分区、作品卡与“查看全部”入口。
- [ ] 班级页 `/learning/classes/:classId`：展示班级信息与个人进度，按教学顺序列作业。
- [ ] 作业页 `/learning/classes/:classId/assignments/:assignmentId`：只列该作业下的作品。
- [ ] 作品详情 `/learning/works/:learnerSlug/:workSlug`：保留渲染与重试，显示所属班级与作业，返回作业页；深链返回学习 Tab。
- [ ] 取消全站作品 Gallery `/learning/works`，旧地址重定向回 `/learning`；取消班级/类型全局筛选。
- [ ] 数据：默认经 qtclass 稳定接口，直连学习云仅作本地/网关未就绪的临时降级；不在前端把全站作品按作业分组。
- [ ] 验收：`npm run lint && npm test && npm run build`；走查“学习 Tab → 我的班 → 班级页 → 作业页 → 作品详情”，核对未登录/未报名只读与错误、空态、返回层级。
- [ ] 正式版 tag 需用户发令。

### 3. docs（`docs/v0.1.0`）

- [ ] 等 provider 与 lite 正式版上线并完成接口、页面落地。
- [ ] 同步：去除 Lite 页面参考的“规划中”标记；更新 `docs/user-guide/index.md`；`docs/api-references/provider.md` 补作业与作品归属接口；`docs/intro/` 与 `docs/dev-guide/` 对齐。
- [ ] 校验：`docs/myst.yml` toc 与站内链接检查、MyST 构建、改动页 `qtcloud-docs docs format`、关键页 `.html` 回读 200。
- [ ] 发布：`docs/v0.1.0` 正式版 tag 需用户发令，GitHub Release 正式版。

### 其他 scope（不纳入当前执行顺序，下一正式版范围与版本号待用户确定）

- [ ] studio：下一正式版范围与版本号待用户确定；确认后按正式版流程执行，详见 [`src/studio/TODO.md`](src/studio/TODO.md)。
- [ ] site：下一正式版范围与版本号待用户确定；确认后按正式版流程执行，详见 [`src/site/TODO.md`](src/site/TODO.md)。
- [ ] cli：下一正式版范围与版本号待用户确定；确认后按正式版流程执行，详见 [`src/cli/TODO.md`](src/cli/TODO.md)。

### 已发布正式版记录待补（不纳入执行顺序）

- [ ] provider `v0.6.1`、lite `v0.7.3`：tag、CHANGELOG、部署与线上回读已完成，GitHub Release 记录缺失；补记录按发布流程执行，不改版本号与 tag。

### 后续：R3「我的作品」（版本号待用户确定）

- [ ] 等作业与作品归属正式版上线；等身份云 `sub` 与学习云 `learner_id`/slug 映射就绪。
- [ ] provider、lite、docs 再按正式版流程排期；不在前端硬编码学员对照表。

## 预发布版（按主 scope 执行顺序）

### 1. provider（下一批版本号待用户确定）

- 上一序列：`v0.6.1-alpha.1..5` → `v0.6.1-beta.1` → 正式版 `v0.6.1`（2026-12-28，跳过 rc，用户发令）；当前无未收口预发布版；该批 tag 与 Deploy 成功，GitHub Release 记录缺失。
- [ ] alpha：完成作业与作品归属的客户端接入与单测；`gofmt -l .` 无输出、`go vet ./...`、`go test ./... -count=1` 通过后发布并回读。
- [ ] beta：完成 handler/路由联调与线上回读；检查错误映射、缓存与旧接口回归。
- [ ] rc 与正式版 tag 需用户发令；只收阻塞缺陷。
- [ ] 跨仓网关新增路由的生产变更需用户单独发令。
- 出口：新接口在 qtclass FC 与公网网关回读通过，旧接口无回归。

### 2. lite（下一批版本号待用户确定）

- 上一序列：`v0.7.3-alpha.1..3` → `v0.7.3-beta.1` → 正式版 `v0.7.3`（2026-12-28，跳过 rc，用户发令）；当前无未收口预发布版；该批 tag 与 Deploy 成功，GitHub Release 记录缺失。
- [ ] alpha：按数据层、页面、路由拆分批次；每批 `npm run lint && npm test && npm run build` 通过后发布并回读线上。
- [ ] beta：完成 390×844 真浏览器检查与既有主链回归；只收阻塞缺陷。
- [ ] rc 与正式版 tag 需用户发令。
- 出口：班级 → 作业 → 作品走查通过，无全站作品 Gallery，既有主链无回归。

### 3. docs

- 已发布：`docs/v0.1.0-alpha.1..4` → `docs/v0.1.0-beta.1` → `docs/v0.1.0-beta.2`（2026-12-30，run `52722872738`）；当前预发布基线为 `beta.2`；历史 alpha.1/alpha.2 GitHub Release 的 Pre-release 标记已补正。
- [ ] `docs/v0.1.0-rc.1`：等文档同步完成后，内容冻结，只修阻塞缺陷（断链、构建失败、错口径、四区边界越界）；全量回归 MyST 构建、toc 与站内链接、关键页 `.html` 回读；`docs/CHANGELOG.md` 定版 `[0.1.0-rc.1]`，打 `docs/v0.1.0-rc.1` tag，GitHub Release 勾 Pre-release；rc 与正式版 tag 需用户发令。
- [ ] `docs/v0.2.0-alpha.1`：等 R3「我的作品」或 Studio 等已发布变化后再启动，只同步已上线内容。

### 其他 scope

- studio：当前预发布版 `v0.3.2-alpha.2`（2026-12-22）已上线，Deploy Studio success，线上 `version.json` 为 `0.3.2-alpha.2`；是否继续 beta/正式版及版本号待用户确定。
- site：无未收口预发布版。
- cli：`Cargo.toml` 为 `0.1.0-alpha.1`，无 tag、无 GitHub Release，不计作已发布预发布版；是否发布待用户确定。
