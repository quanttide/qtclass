# qtclass-docs TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)；仓根 [`TODO.md`](../TODO.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag 需用户发令。
> 本文件不进 `myst.yml` 站点目录。

## 正式版

### 已发布

- `docs/v0.1.0`（2026-12-31）、`docs/v0.1.1`（2026-12-31）、`docs/v0.1.2`（2026-12-31）已定版并上线，记录见 [`STATUS.md`](STATUS.md) 与 `CHANGELOG.md`。

### `docs/v0.1.3`（下一正式版，已定号）

- [x] 内容已写入 `[Unreleased]`：Provider API 参考按五个内容接口重写；class 口径；测试目录移除 `.sh` 的说明同步。
- [ ] 校验：`docs/myst.yml` toc 引用存在；站内链接与锚点有效；MyST 构建通过；改动页 `qtcloud-docs docs format` 无新增越界；关键页 `.html` 回读 200。
- [ ] 定版：`docs/CHANGELOG.md` 定 `[0.1.3]`；tag `docs/v0.1.3`；GitHub Release 正式版；Deploy Docs 成功并回读；正式版 tag 需用户发令。

### 后续正式版（版本号待用户确定）

- [ ] 等 R3「我的作品」、Studio 或接口变化已发布后再同步；不预写未上线功能。
- [ ] 按已发布接口更新 `api-references`、`user-guide`、`dev-guide`；正式版 tag 需用户发令。

## 预发布版

### 已发布（上一批预发布：`docs/v0.1.0-beta.2`，2026-12-30）

- [x] 文档四区边界写入 `CONTRIBUTING.md`；intro 三篇、用户指南、开发者指南与 API 参考整理。
- [x] 历史 `docs/v0.1.0-alpha.1`、`docs/v0.1.0-alpha.2` 的 GitHub Release 已补正为 Pre-release。
- [x] `docs/CHANGELOG.md` 定版 `[0.1.0-beta.2] - 2026-12-30`；tag `docs/v0.1.0-beta.2`；GitHub Release Pre-release。
- [x] Deploy Docs run `52722872738` success；关键页 12 个 `.html` 回读 200。

当前无未收口预发布版。

### 下一批

- `docs/v0.1.3` 走正式版直接发布，不再出预发布；流程见上方「正式版」。
- 后续预发布待 R3「我的作品」或 Studio 等实际发布后再启动；只同步已上线内容。
