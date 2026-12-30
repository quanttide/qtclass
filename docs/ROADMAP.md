# qtclass-docs ROADMAP

qtclass 文档站（`docs/`，MyST）的**正式版本**规划与跨端节奏。当前预发布基线 `docs/v0.1.0-beta.2`（2026-12-30）：文档四区边界写入 `CONTRIBUTING.md`，intro 三篇收束为稳定定位与概念，用户指南承接当前版本操作，开发者指南与 API 参考对齐职责与契约。Lite 学习功能方向已改为“学习以班级为中心组织作业，以作业为中心组织作品”，对应页面参考已按规划改写并标注规划态，待 lite 实装后解冻。

文档站只讲已成立的东西：本目录的 `ROADMAP.md` 与 `TODO.md` 是 scope 规划文件，不进 MyST 站点目录；未发布的设计不预写进站点页面。例外：本轮按用户方向先把 Lite 学习重整的页面参考改写并标注“规划中”，待实装后转正与冻结。

## v0.1.0：首次正式版

目标：以 `beta.2` 为基线，在 Lite 学习功能重整（班级 → 作业 → 作品）实装并完成文档同步后，冻结文档站首个正式版，范围不再扩张。

### 做

- 内容冻结：按 `CONTRIBUTING.md` 的文档四区边界执行——intro 只保留稳定定位与概念，user-guide 说明当前版本操作，dev-guide 说明架构与数据归属，API 参考只写接口契约与页面规格；清除旧口径与跨区重复。
- 学习重整同步：待 lite 实装班级页、作业页与作品详情返回层级后，去除 Lite 页面参考的规划态标记，补用户指南与 Provider 作业契约，再冻結。
- 发布前校验：`docs/myst.yml` 的 toc 引用全部存在；站内链接与锚点有效；MyST 构建通过；关键页面 `.html` 线上回读 200；改动页运行 `qtcloud-docs docs format`，不新增越界。
- 发布：`docs/v0.1.0` 正式 tag（需用户发令），Deploy Docs 成功，GitHub Release 非 Pre-release。

### 不做

- 不把 `ROADMAP.md` / `TODO.md` 或未发布规划编入站点 toc 与页面。
- 不为未上线功能（R3「我的作品」、Studio 后续页面、支付/进度契约演进）提前写文档；不借文档版本改产品与 API。

### 出口

- `docs.class.quanttide.com` 首页、介绍（简介/课程/学习）、用户指南、开发者指南、API 参考（Provider/Lite/Studio）关键页均返回 200，四区边界无交叉越界，无旧口径与坏链。
- 用户确认发 `docs/v0.1.0` 正式版。

## v0.2.0（候选）：跟随产品版本同步

- 触发：Lite 学习功能重整（班级 → 作业 → 作品）实装、provider 作业与作品归属契约落地、R3「我的作品」与账号映射落地，或 Studio 工作台、支付/进度契约有变更并已发布。
- 候选范围：按已发布接口更新 `api-references` 与 `user-guide`（班级页、作业页、作品详情返回层级）；`dev-guide` 补作业与作品归属的数据归属变化；`intro` 只在产品定位或核心概念变化时更新，不随界面细节变化。
- 约束：文档跟随功能发布，事实以各云与当前契约为准；不重复定义课程/学习契约；文档版本不决定产品版本。

## 版本与发布纪律

- tag 轴独立：`docs/vX.Y.Z`，一条 tag 一推，已发 tag 不覆盖不重打；预发布 alpha/beta/rc 的 GitHub Release 勾 Pre-release，正式版不勾。
- alpha/beta 预发布完成本地校验、构建与线上回读后默认发布；rc/正式 tag 仍需用户发令，版本号由用户定。
- 每次发布：`docs/CHANGELOG.md` 定版段 + tag + GitHub Release（标题 = tag 名，正文取该版本 CHANGELOG 段）+ Deploy Docs 成功并回读。
