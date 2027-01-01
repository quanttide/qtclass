# qtclass-docs TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)；仓根 [`TODO.md`](../TODO.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag 需用户发令。
> 本文件不进 `myst.yml` 站点目录。

## 正式版

### 已发布

- `docs/v0.1.0`（2026-12-31）、`docs/v0.1.1`（2026-12-31）、`docs/v0.1.2`（2026-12-31）、`docs/v0.1.3`（2026-12-31）已定版并上线，记录见 [`STATUS.md`](STATUS.md) 与 `CHANGELOG.md`。

### 后续正式版（版本号待用户确定）

- [ ] 等 R3「我的作品」、Studio 或接口变化已发布后再同步；不预写未上线功能。
- [ ] 待发布内容已写入 `[Unreleased]`：关联设计页六节重排；部署先传哈希资源再传页面。
- [ ] 按已发布接口更新 `api-references`、`user-guide`、`dev-guide`；正式版 tag 需用户发令。

## 预发布版

### `docs/v0.2.0-alpha.2`（当前预发布）

- [x] 内容已收口：关联设计六节、Provider 去重、Lite/用户指南/简介对齐当前行为、Studio 规范去重、术语入口同步、脱敏、部署资源顺序。
- [x] 定版：`docs/CHANGELOG.md` 定 `[0.2.0-alpha.2]`（修部署排除参数，替代失败的 alpha.1）；tag `docs/v0.2.0-alpha.2`。
- [x] Deploy Docs run `53099619354` success；GitHub Release Pre-release 已建；关键页回读 200（正文已对齐当前行为，无真实学员姓名残留）。

### 失败未发布

- `docs/v0.2.0-alpha.1`：Deploy Docs 在 `Upload pages` 因 ossutil 不支持 `--exclude` 目录模式失败；不改写已推 tag，由 `docs/v0.2.0-alpha.2` 替代。

### 已发布（上一批预发布：`docs/v0.1.0-beta.2`，2026-12-30）

- [x] 文档四区边界写入 `CONTRIBUTING.md`；intro 三篇、用户指南、开发者指南与 API 参考整理。
- [x] 历史 `docs/v0.1.0-alpha.1`、`docs/v0.1.0-alpha.2` 的 GitHub Release 已补正为 Pre-release。
- [x] `docs/CHANGELOG.md` 定版 `[0.1.0-beta.2] - 2026-12-30`；tag `docs/v0.1.0-beta.2`；GitHub Release Pre-release。
- [x] Deploy Docs run `52722872738` success；关键页 12 个 `.html` 回读 200。

当前预发布为 `docs/v0.2.0-alpha.2`（见上），无其他未收口预发布版。

### 下一批

- 后续预发布待 R3「我的作品」或 Studio 等实际发布后再启动；只同步已上线内容。
