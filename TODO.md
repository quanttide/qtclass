# qtclass TODO

> 本文件写正式版与预发布版待办，执行顺序由主 scope 统一协调。**本轮发布顺序判断**：网关新路由（`/qtclass/levels` `/examples` `/lessons`，撤 `/content`）→ provider `v0.7.0-alpha.1` → lite `v0.7.4-alpha.1` 与 studio `v0.3.2-alpha.3` 同窗紧跟 → docs `docs/v0.1.3` → cli `cli/v0.1.0-alpha.1`；site 不发；R3「我的作品」排在其后。理由：旧 lite/studio 调 `/cohorts` 与 `/content`，新 provider 上线后即 404，而新客户端又依赖新接口，无法隔批，只能压在同一发版窗口。
> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版规划）与 [`STATUS.md`](STATUS.md)（现状）。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag、跨仓网关生产变更、terraform apply、生产数据迁移、parent/root submodule 指针推送需用户单独发令。

## 正式版（按主 scope 执行顺序）

### 0. 发版窗口（本轮顺序）

- [x] 网关先备：`deploy.sh` 登记 `/qtclass/classes` 与 `/qtclass/levels` `/qtclass/examples` `/qtclass/lessons`，撤 `/qtclass/cohorts` `/qtclass/content` `/qtclass/tasks` `/qtclass/admin/cohorts/{id}`；平台仓 `531c8a4`。
- [x] provider：`v0.7.0-alpha.1`（run `52937701433`）与修缺 `v0.7.0-alpha.2`（run `52938904130`）均 success；网关五个内容接口 200、`/qtclass/content` 与 `/qtclass/cohorts` 404。
- [x] 同窗紧跟：studio `studio/v0.3.2-alpha.3`（run `52938173377` success，`version.json`=0.3.2-alpha.3）；lite `lite/v0.7.4-alpha.1` 构建失败，已发 `lite/v0.7.4-alpha.2`（run `52938483460` success，线上 JS 含五接口路径）。
- [x] docs `docs/v0.1.3`：定版 + tag + GitHub Release 正式版 + Deploy Docs run `52938710056` success + 关键页回读 200。
- [x] cli `cli/v0.1.0-alpha.1`：本地门禁与 release 构建通过，线上网关校验通过，tag 与 GitHub Release Pre-release 已建。

### 1. provider（`v0.7.0`，破坏性，已定号）

- [ ] 本轮破坏性契约已落地待发：class 更名（`/classes`、`classId`、错误码）、`/content` 拆 `/levels` `/courses` `/classes` `/examples` `/lessons`、移除 `PUT /admin/cohorts/{id}`；按 `src/provider/TODO.md` 的 `v0.7.0-alpha.1` 批先发。
- [ ] 等学习云提供班级作业清单与作品所属作业的数据；未提供前不在 provider 构造假数据。
- [ ] 后续批次：班级报名用例落地（alpha.2）、作业与作品归属透传（alpha.3）、字段溯源表与正名（alpha.4）、权限收口（alpha.5）、beta.1 冻结、rc.1 与正式版 `v0.7.0`。
- [ ] 不做：不持作品数据、不接 Gitea token、不缓存作品字节、不做作品写操作。
- [ ] 正式版 tag 与 GitHub Release 需用户发令；发布后回读 qtclass FC 与公网网关。

### 2. lite（`v0.7.4`，已定号）

- [x] 契约适配已完成：内容装载分接口取数、class 口径与 `classId` 字段。
- [ ] 与 provider `v0.7.0` 同窗发 `lite/v0.7.4-alpha.1`；随后 beta.1 → 正式版 `lite/v0.7.4`（rc 与正式版 tag 需用户发令）。
- [ ] 后续正式版（版本号待用户确定）：学习 Tab `/learning` 只列“我的班”；班级页 `/learning/classes/:classId` 按教学顺序列作业；作业页 `/learning/classes/:classId/assignments/:assignmentId` 只列该作业下的作品；作品详情保留 `/learning/works/:learnerSlug/:workSlug` 并显示所属班级与作业；取消全站作品 Gallery `/learning/works`，旧地址重定向回学习 Tab。

### 3. docs（`docs/v0.1.3`，已定号）

- [x] 本轮文档改动已写入 `[Unreleased]`：Provider API 参考按五个内容接口重写、class 口径、测试目录清 `.sh` 说明。
- [ ] 校验：`docs/myst.yml` toc 与站内链接检查、MyST 构建、改动页 `qtcloud-docs docs format`、关键页 `.html` 回读 200。
- [ ] 发令后定版 `[0.1.3]` + tag `docs/v0.1.3` + GitHub Release 正式版 + Deploy Docs + 回读。
- [ ] 后续正式版：随 R3「我的作品」、Studio 或接口变化再同步，版本号待用户确定。

### 其他 scope

- [ ] studio（`v0.3.2` 预发布线进行中）：发 `studio/v0.3.2-alpha.3`（班级页只读 + class 口径），再 beta.1 → 正式版 `studio/v0.3.2`；详见 [`src/studio/TODO.md`](src/studio/TODO.md)。
- [ ] cli（首个预发布 `cli/v0.1.0-alpha.1`）：本地门禁、构建与安装验证、tag 与 GitHub Release Pre-release（需发令）；详见 [`src/cli/TODO.md`](src/cli/TODO.md)。
- [ ] site（无待发）：下一正式版范围与版本号待用户确定；详见 [`src/site/TODO.md`](src/site/TODO.md)。

### 后续：R3「我的作品」（版本号待用户确定）

- [ ] 等作业与作品归属正式版上线；等身份云 `sub` 与学习云 `learner_id`/slug 映射就绪。
- [ ] provider、lite、docs 再按正式版流程排期；不在前端硬编码学员对照表。

## 预发布版（按主 scope 执行顺序）

### 0. 预发布环境 staging（已就绪）

- 环境边界：域名 `class.quanttidetech.com` / `lite.class.quanttidetech.com` / `studio.class.quanttidetech.com` / `docs.class.quanttidetech.com`，网关 `api.quanttidetech.com` rc 组（`/qtclass/*` 与课程云只读路由）；state key `qtclass/staging.tfstate`；桶 `qtclass-staging-site` / `qtclass-staging-lite` / `qtclass-staging-studio` / `qtclass-staging-docs`；provider staging FC `qtclass-staging`；GitHub Environment `staging`（无保护规则）。
- 首次预发布 tag 与 run 结论：provider `provider/v0.7.0-alpha.3`（run `53284519356` success）、lite `lite/v0.7.4-alpha.3`（run `53286874438` success）、site `site/v0.2.2-alpha.1`（run `53286879595` success）、studio `studio/v0.3.2-alpha.4`（run `53286882983` success）、docs `docs/v0.2.0-alpha.3`（run `53285796384` success）。
- 与正式版的差别：正式版发布现在也走 GitHub Release published（prod environment 尚未创建，首次正式 Release 时创建/按需配置审批）；预发布域名为 staging 独立域与独立资源，不碰 prod。

### 1. provider（`v0.7.0` 预发布线）

- 上一序列：`v0.6.1-alpha.1..5` → `v0.6.1-beta.1` → 正式版 `v0.6.1`（2026-12-28，跳过 rc，用户发令）；当前无未收口预发布版。
- [ ] 当前批 `provider/v0.7.0-alpha.1`：破坏性契约收口（class 更名、五个内容接口、去班级写回）；闸门绿后发 tag 并回读；alpha/beta 按授权发，rc 与正式版需发令。
- [ ] 后续批次按 [`src/provider/TODO.md`](src/provider/TODO.md)：alpha.2 报名用例 → alpha.3 作业透传 → alpha.4 溯源表 → alpha.5 权限 → beta.1 → rc.1 → v0.7.0。
- [ ] 跨仓网关新增路由的生产变更需用户单独发令。
- 出口：新接口在 qtclass FC 与公网网关回读通过，所有旧接口按 CHANGELOG 契约回归。

### 2. lite（`v0.7.4` 预发布线）

- 上一序列：`v0.7.3-alpha.1..3` → `v0.7.3-beta.1` → 正式版 `v0.7.3`（2026-12-28，跳过 rc，用户发令）；当前无未收口预发布版。
- [ ] `lite/v0.7.4-alpha.1`：契约适配批次，`npm run lint && npm test && npm run build` 通过后发 tag 并回读；与 provider `v0.7.0-alpha.1` 同窗。
- [ ] `lite/v0.7.4-beta.1`：主链回归，只收阻塞缺陷；rc 与正式版需用户发令。
- 后续批（学习以班级为中心，版本号待用户确定）待 provider 作业归属接口上线后启动。

### 3. docs

- 已发布预发布：`docs/v0.1.0-alpha.1..4` → `docs/v0.1.0-beta.1` → `docs/v0.1.0-beta.2`（2026-12-30，run `52722872738`）；当前无未收口预发布版。
- `docs/v0.1.3` 走正式版直接发布，不再出预发布；后续预发布随 R3「我的作品」或 Studio 变化再启动。

### 其他 scope

- studio：当前批 `studio/v0.3.2-alpha.3`（班级页只读 + class 口径），与 provider `v0.7.0` 同窗；随后 beta.1 → 正式版 `v0.3.2`（发令）。
- site：无未收口预发布版。
- cli：首个预发布 `cli/v0.1.0-alpha.1` 待发（`Cargo.toml` 已是 `0.1.0-alpha.1`，无 tag、无 GitHub Release）；需发令，发布通道待确认。

### 下一迭代：预发布演练缺口（2027-01-02 实测）

- 事实：注册与登录在 staging 可走（lite 我的页 → 登录 → 注册 tab，用新用户名与密码点「注册并登录」，约 10 秒后登录成功，页面显示账号与我的钱包等；API 同路径注册/登录 200）；报名不可达（staging 课程云 `/qtcloud-course/courses` 与 `/lessons` 均 0 条，qtclass `/qtclass/classes` 与 staging 学习云 `/classes` 均 0 条，lite 课程页在空内容下只渲染占位，进不到课程详情页里「报名这个班」的班级行）。
- 事实：交作业不存在（qtclass lite `src/lite/src` 对 `assignment|作业|submission` 0 命中，学习页只有「我的班（还没报名，去课程页选一期）」与「学员作品（还没有学员作品）」；学习云 `/classes/{id}/assignments` 需班级 id，无班时 404 `class_not_found`）。

- [ ] A. 预发布数据底座：staging 身份云准备管理员（或用 seed 脚本的令牌方式）→ staging 课程云 seed 1 门课（含 1 课时 + 1 个作业）→ staging 学习云建 1 个演练班并导入该测试学籍；写成可重复脚本，不写正式库、不复制正式数据。
- [ ] B. qtclass provider 接作业：把学习云 assignments / submissions 契约补进 `docs/api-references/provider.md`，实现透传与测试。
- [ ] C. lite 作业界面：班级页 → 作业页 → 提交表单（列表 / 提交 / 我的提交），空态、未登录、无班三态不白屏；同时在空课程 / 空班级时把占位英文 `Courses` 改中文空态。
- [ ] D. 复测：staging 用新账号真浏览器走通 注册 → 登录 → 报名 → 交作业；另安排一次正式注册验证码链路实测（staging 开 console 发送器或真号）。
- 不做：不把正式数据抄进 staging，不在正式环境演练。
