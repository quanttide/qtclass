# qtclass-docs TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)；仓根 [`TODO.md`](../TODO.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag 需用户发令。
> 本文件不进 `myst.yml` 站点目录。

## 正式版

### `docs/v0.1.0`（首次正式版）

- [ ] 等产品页面与接口上线完成后同步文档；未上线内容不写入站点。
- [ ] 同步：去除 Lite 页面参考的“规划中”标记；更新 `docs/user-guide/index.md`；`docs/api-references/provider.md` 补作业与作品归属接口；`docs/intro/` 与 `docs/dev-guide/` 对齐。
- [ ] 校验：`docs/myst.yml` toc 引用存在；站内链接与锚点有效；MyST 构建通过；改动页 `qtcloud-docs docs format` 无新增越界；关键页 `.html` 回读 200。
- [ ] 定版：`docs/CHANGELOG.md` 写 `[0.1.0]`；正式版 tag `docs/v0.1.0` 需用户发令；GitHub Release 非 Pre-release；Deploy Docs 成功并回读。

### `docs/v0.2.0`（后续正式版）

- [ ] 等 R3「我的作品」、Studio 或接口变化已发布后再同步；不预写未上线功能。
- [ ] 按已发布接口更新 `api-references`、`user-guide`、`dev-guide`；正式版 tag 需用户发令。

## 预发布版

### 已发布 `docs/v0.1.0-beta.2`（2026-12-30）

- [x] 历史 `docs/v0.1.0-alpha.1`、`docs/v0.1.0-alpha.2` 的 GitHub Release 已补正为 Pre-release。

- [x] 文档四区边界写入 `CONTRIBUTING.md`；intro 三篇、用户指南、开发者指南与 API 参考整理。
- [x] `docs/CHANGELOG.md` 定版 `[0.1.0-beta.2] - 2026-12-30`；tag `docs/v0.1.0-beta.2`；GitHub Release Pre-release。
- [x] Deploy Docs run `52722872738` success；关键页 12 个 `.html` 回读 200。

### 下一批：`docs/v0.1.0-rc.1`（冻结，需用户发令）

- [ ] 等文档同步完成后进行内容冻结，只修阻塞缺陷（断链、构建失败、错口径、四区边界越界）。
- [ ] 全量回归：MyST 构建、toc 与站内链接检查、关键页 `.html` 线上回读；对照 `ROADMAP.md` 与 `STATUS.md` 逐项确认。
- [ ] 定版与发布：`docs/CHANGELOG.md` 写 `[0.1.0-rc.1]`；tag `docs/v0.1.0-rc.1`；GitHub Release 勾 Pre-release；Deploy Docs 成功并回读。
- [ ] rc 与正式版 tag 需用户发令。

### 后续：`docs/v0.2.0-alpha.1`

- [ ] 等 R3「我的作品」或 Studio 等实际发布后再启动；只同步已上线内容。
