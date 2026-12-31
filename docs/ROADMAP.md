# qtclass-docs ROADMAP

现状见 [`STATUS.md`](STATUS.md)；本文件只写 docs 正式版规划；发布安排见 [`TODO.md`](TODO.md)。
文档站只讲已上线内容：本目录的 `ROADMAP.md` 与 `TODO.md` 是 scope 规划文件，不进 MyST 站点目录。

## 正式版

### 当前正式版

`docs/v0.1.2`（2026-12-31）。

### `docs/v0.1.0`（首次正式版）

- 状态：已完成（2026-12-31）。
- 范围：按 `CONTRIBUTING.md` 的文档四区边界冻结文档站内容；以已上线产品内容为准，去除 Lite 页面参考中的未上线标记，同步用户指南、Provider API 参考与开发者指南中的数据归属。
- 校验：`docs/myst.yml` toc 引用存在；站内链接与锚点有效；MyST 构建通过；改动页 `qtcloud-docs docs format` 无新增越界；关键页 `.html` 线上回读 200。
- 不做：不把 `ROADMAP.md` / `TODO.md` 编入站点 toc；不预写未上线功能（R3「我的作品」、Studio 后续页面、支付/进度变化）。
- 发布：`docs/v0.1.0` 正式版 tag 需用户发令，按正式版发布。

### `docs/v0.1.3`（下一正式版，已定号）

- 范围：Provider API 参考按 `/levels` `/courses` `/classes` `/examples` `/lessons` 五个内容接口重写、去 `/content` 聚合载荷与 `version`；class 口径统一；测试目录移除 `.sh` 的说明同步。
- 暂不触发 `intro` 改写（定位与核心概念未变）。
- 发布：`docs/CHANGELOG.md` 定版 `[0.1.3]` + tag `docs/v0.1.3` + GitHub Release 正式版 + Deploy Docs + 线上回读；正式版 tag 需用户发令。

### 后续正式版（版本号待用户确定）

- 触发：R3「我的作品」、Studio 或接口变化已发布。
- 范围：按已发布接口更新 `api-references`、`user-guide`、`dev-guide`；`intro` 只在定位或核心概念变化时更新。
- 发布：正式版 tag 需用户发令，按正式版发布。
