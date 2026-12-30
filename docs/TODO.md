# qtclass-docs TODO（按预发布版本组织）

> 配套 [`ROADMAP.md`](ROADMAP.md) 与仓根 [`TODO.md`](../TODO.md)；本文件写**预发布版本**的执行计划，正式线规划见 ROADMAP。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后默认发布；rc/正式 tag 仍需用户发令。
> 文档站只讲已成立内容；本文件不进 `myst.yml` 站点目录。

## 版本线

| 版本 | 性质 | 主题 | 状态 |
|:--|:--|:--|:--|
| `docs/v0.1.0-alpha.1..4` | 预发布·历史 | 首版文档站、目录排序、`sortOrder` 与容错口径更正 | 已发布（至 2026-12-21） |
| `docs/v0.1.0-beta.1` | 预发布·历史 | intro 重写（课堂/课程/学习）、各文档对齐现行产品与接口；docs scope 规划纳入主 scope | 已发布（2026-12-30） |
| `docs/v0.1.0-beta.2` | 预发布·当前基线 | 文档四区边界写入 `CONTRIBUTING.md`；intro 收束为稳定定位与概念；用户/开发/API 参考归位 | 已发布（2026-12-30） |
| `docs/v0.1.0-rc.1` | 预发布·下一批（冻结） | 待 Lite 学习重整实装并同步页面参考后冻结回归，交正式版 | 未启动（需用户发令） |
| `docs/v0.2.0-alpha.1` | 预发布·候选列车 | 跟随 R3「我的作品」/Studio 等产品发布同步文档 | 依赖产品版本 |

---

## 已发布 `docs/v0.1.0-beta.2`（2026-12-30）

- [x] 文档分区边界写入 `CONTRIBUTING.md`：介绍、用户指南、开发者指南、API 参考四区职责与“同一事实只写一处”规则
- [x] 重写 `docs/intro/index.md`、`course.md`、`learn.md` 为稳定定位与概念，去除随平台迭代变化的入口与页面细节
- [x] `docs/user-guide/index.md` 承接当前版本的学员操作说明（课程展示、课时阅读与消费、班级报名、学习进度、作品集、我的账号与钱包）
- [x] `docs/dev-guide/` 与 `docs/api-references/` 归位：Studio 页面规格移入 Studio 页面参考，Provider 配置归开发者指南，API 参考删除实现路径与规划口吻，Lite 页面参考去除代码路径与未来版本表述
- [x] 更新 `docs/index.md` 栏目说明与 `docs/CHANGELOG.md` `[0.1.0-beta.2] - 2026-12-30`
- [x] tag `docs/v0.1.0-beta.2`；GitHub Release（Pre-release）；Deploy Docs run `52722872738` success
- [x] 线上关键页 12 个 `.html` 回读 200（首页、简介/课程/学习、用户指南、开发者指南及 Provider/Studio 两页、Studio 页面参考、Lite 页面参考）

---

## 后续预发布：`docs/v0.1.0-rc.1`（冻结，需用户发令）

- [ ] 1. **内容冻结**：不再新增或改写内容，只收阻塞缺陷（断链、构建失败、错口径、四区边界越界）。
- [ ] 2. **全量回归**：MyST 构建、`myst.yml` toc 与站内链接检查、关键页面 `.html` 线上回读；对照 `ROADMAP.md` 的 `v0.1.0` 出口逐项确认。
- [ ] 3. **定版与发布**：`docs/CHANGELOG.md` 加 `[0.1.0-rc.1]`；tag `docs/v0.1.0-rc.1`；GitHub Release Pre-release；Deploy Docs 成功并回读。
- 出口：无未处理阻塞、构建/部署/线上一致，交 `docs/v0.1.0` 正式版（按 ROADMAP 执行，正式 tag 需用户发令）。

## 后续预发布候选：`docs/v0.2.0-alpha.1`（暂不启动）

- 触发：provider `v0.6.2` / lite `v0.7.4` 的 R3「我的作品」与账号映射，或 Studio 页面/契约变化实际发布后再开批次；只同步已成立内容，不提前写未成立设计。
