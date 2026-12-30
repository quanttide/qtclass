# qtclass-docs ROADMAP

qtclass 文档站（`docs/`，MyST）的 version 规划与跨端节奏。当前预发布基线 `docs/v0.1.0-beta.1`（2026-12-30）：intro 三篇定调（课堂、课程、学习），用户指南按学员旅程，开发者指南与 API 参考对齐现行职责与契约。

文档站只讲已成立的东西：本目录的 `ROADMAP.md` 与 `TODO.md` 是 scope 规划文件，不进 MyST 站点目录；未发布的设计不预写进站点页面。

## v0.1.0：首次正式版

目标：把 beta.1 冻结为文档站首个正式版，范围不再扩张。

### 做

- 内容冻结：intro（课堂、课程、学习）、用户指南、开发者指南、Provider/Studio API 参考与 Lite 页面参考与现行产品一致，无旧口径（理论课/实践课、微专业、训练营、三类学员、Studio 学员上课端、实践页、众包任务）。
- 校验：`docs/myst.yml` 的 toc 引用全部存在且顺序稳定；站内链接无坏链；MyST 构建通过；关键页面线上回读 200。
- 发布：`docs/v0.1.0` 正式 tag（需用户发令），Deploy Docs 成功，GitHub Release 非 Pre-release。

### 不做

- 不把 `ROADMAP.md` / `TODO.md` 或未发布规划编入站点 toc 与页面。
- 不为未上线功能（R3「我的作品」、Studio 后续页面、支付/进度契约演进）提前写文档；不借文档版本改产品与 API。

### 出口

- `docs.class.quanttide.com` 首页、介绍（课堂/课程/学习）、用户指南、开发者指南、API 参考（Provider / Lite / Studio）均 200，无旧口径与坏链。
- 用户确认发 `docs/v0.1.0` 正式版。

## v0.2.0（候选）：跟随产品版本同步

- 触发：provider `v0.6.2` / lite `v0.7.4` 的 R3「我的作品」与账号映射落地，或 Studio 工作台、支付/进度/学员作品契约有变更并已发布。
- 候选范围：学习页「我的作品」说明与相关 API 字段；Studio 页面参考补齐；Lite 页面参考随版本演进；只有内容量需要时才做导航/检索调整。
- 约束：文档跟随功能发布，事实仍以各云为准；不重复定义课程/学习契约；文档版本不决定产品版本。

## 版本与发布纪律

- tag 轴独立：`docs/vX.Y.Z`，一条 tag 一推，已发 tag 不覆盖不重打；预发布 alpha/beta/rc 的 GitHub Release 勾 Pre-release，正式版不勾。
- alpha/beta 预发布完成本地校验、构建与线上回读后默认发布；rc/正式 tag 仍需用户发令，版本号由用户定。
- 每次发布：`docs/CHANGELOG.md` 定版段 + tag + GitHub Release（标题 = tag 名，正文取该版本 CHANGELOG 段）+ Deploy Docs 成功并回读。
