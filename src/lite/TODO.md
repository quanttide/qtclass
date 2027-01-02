# qtclass-lite TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag 需用户发令。

## 正式版

### `v0.7.4`（下一正式版，已定号）：适配 provider v0.7.0 契约

- [x] 内容装载改分接口取数：`loadContent()` 并发请求 `/levels` `/courses` `/classes` `/examples` `/lessons` 并各自校验后汇总；移除 `version` 与 `/content` 聚合校验。
- [x] 班级模型与文案统一为 class：`models/class.ts`、`classId` 字段、样式类与载荷键改名。
- [x] 与 provider `v0.7.0` 同窗发布：`lite/v0.7.4-alpha.1` 构建失败（Duplicate identifier classId），已由 `lite/v0.7.4-alpha.2` 修复并上线（Deploy Lite run `52938483460` success，线上 JS 含五个内容接口路径）；再按需 beta.1 → 正式版 `lite/v0.7.4`。
- [ ] 正式版 tag 需用户发令；旧版 lite（v0.7.3）调 `/cohorts` 与 `/content`，新 provider 上线后会 404，不可隔批发布。

### 后续正式版（版本号待用户确定）：学习以班级为中心组织作业，以作业为中心组织作品

- [ ] 等 qtclass 接口提供作业与作品归属数据；未就绪前不在 lite 用全站作品拼作业。
- [ ] 数据层：作品模型补作业归属（作业 id/标题）；新增按班级取作业、按作业取作品的读取能力；保留单件作品档案与内容取数。
- [ ] 学习 Tab `/learning`：只列“我的班”，移除“学员作品”分区、作品卡与“查看全部”入口。
- [ ] 班级页 `/learning/classes/:classId`：展示班级信息与个人进度，按教学顺序列作业。
- [ ] 作业页 `/learning/classes/:classId/assignments/:assignmentId`：只列该作业下的作品。
- [ ] 作品详情 `/learning/works/:learnerSlug/:workSlug`：保留渲染与重试，显示所属班级与作业，返回作业页；深链返回学习 Tab。
- [ ] 路由兼容：取消 `/learning/works`，旧地址重定向回 `/learning`；取消班级/类型全局筛选。
- [ ] 数据：默认经 qtclass 稳定接口，直连学习云仅作临时降级；不在前端做学员目录 join。
- [ ] 测试：覆盖学习 Tab 无作品分区、班级页作业顺序与空态/失败、作业页只列本作业作品、详情返回层级、旧 Gallery 重定向、未登录/未报名只读、换号不串数据；既有课程/课时/报名/钱包/我的主链无回归。
- [ ] 验收：`npm run lint && npm test && npm run build`；390×844 真浏览器走查“学习 Tab → 我的班 → 班级页 → 作业页 → 作品详情”。
- [ ] 正式版 tag 需用户发令。

### R3「我的作品」（版本号待用户确定）

- [ ] 等作业与作品归属正式版上线、账号映射就绪后再启动。

## 预发布版

### 已发布

`v0.7.3-alpha.1..3` → `v0.7.3-beta.1` → 正式版 `v0.7.3`（2026-12-28，跳过 rc，用户发令）；当前未收口预发布版：`lite/v0.7.4-rc.1` 待回读；该批 tag 与 GitHub Release 已齐（正式版非 Pre-release，alpha/beta 为 Pre-release），Deploy run `52341023247` success、线上回读已完成。

### 下一批 `lite/v0.7.4`

- [ ] `lite/v0.7.4-alpha.1`：契约适配批次，`npm run lint && npm test && npm run build` 通过后发 tag 并回读线上。
- [ ] `lite/v0.7.4-beta.1`：完成既有主链回归；只收阻塞缺陷。
- [ ] rc 与正式版 tag 需用户发令；正式版 `lite/v0.7.4` 回读。

### 后续批（版本号待用户确定，学习以班级为中心）

- [ ] alpha：按数据层、页面、路由拆分批次；每批 `npm run lint && npm test && npm run build` 通过后发布并回读线上。
- [ ] beta：完成 390×844 真浏览器走查与既有主链回归；只收阻塞缺陷。
- [ ] rc 与正式版 tag 需用户发令。
- 出口：班级 → 作业 → 作品走查通过，无全站作品 Gallery，既有主链无回归。
