# qtclass-docs TODO（按预发布版本组织）

> 配套 [`ROADMAP.md`](ROADMAP.md) 与仓根 [`TODO.md`](../TODO.md)；本文件写**预发布版本**的执行计划，正式线规划见 ROADMAP。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后默认发布；rc/正式 tag 仍需用户发令。
> 文档站只讲已成立内容；本文件不进 `myst.yml` 站点目录。

## 版本线

| 版本 | 性质 | 主题 | 状态 |
|:--|:--|:--|:--|
| `docs/v0.1.0-alpha.1..4` | 预发布·历史 | 首版文档站、目录排序、`sortOrder` 与容错口径更正 | 已发布（至 2026-12-21） |
| `docs/v0.1.0-beta.1` | 预发布·当前基线 | intro 重写（课堂/课程/学习）、各文档对齐现行产品与接口；docs scope 规划纳入主 scope | 已发布（2026-12-30） |
| `docs/v0.1.0-beta.2` | 预发布·候选（按需） | 仅在 beta.1 线上/构建/链接发现缺口时修正 | 未启动 |
| `docs/v0.1.0-rc.1` | 预发布·冻结候选 | 冻结回归，交正式版 | 未启动（需发令） |
| `docs/v0.2.0-alpha.1` | 预发布·候选列车 | 跟随 R3「我的作品」/Studio 等产品发布同步文档 | 依赖产品版本 |

---

## 已发布 `docs/v0.1.0-beta.1`（2026-12-30）

- [x] intro 三篇（课堂、课程、学习）重写并按用户旅程叙事；新增 `intro/course.md`、`intro/learn.md` 并注册进 `myst.yml`
- [x] README、用户指南、开发者指南、Provider/Studio API 参考按现行产品对齐，清除旧口径与实践/众包残留
- [x] 新增 docs scope 规划 [`ROADMAP.md`](ROADMAP.md) 与 [`TODO.md`](TODO.md)，并加入主 scope 版本列车（根 `ROADMAP.md`/`TODO.md`）
- [x] `docs/CHANGELOG.md` 定版 `[0.1.0-beta.1] - 2026-12-30`；tag `docs/v0.1.0-beta.1`；GitHub Release（Pre-release）
- [x] Deploy Docs run `52718035740` success；GitHub Release `docs/v0.1.0-beta.1`（Pre-release）；线上回读首页、介绍（含课程/学习）、用户指南、开发者指南、Provider/Lite/Studio API 参考共 9 页均 200，intro 无旧口径

---

## 后续预发布：`docs/v0.1.0-beta.2`（候选，按需）

> 迭代上限：只修 beta.1 线上或构建暴露的缺口；没有缺口就跳过，直接进入 rc.1。

- [ ] 1. **线上走查**：首页、介绍（课堂/课程/学习）、用户指南、开发者指南、Provider API 参考、Lite 页面参考、Studio 页面参考逐页打开，确认 200、导航/返回正常、无 404。
- [ ] 2. **构建与链接自检**：`myst.yml` toc 文件全部存在；相对链接、锚点、图片路径有效；MyST 构建无报错、无死链提示。
- [ ] 3. **旧口径复核**：README 与 docs（除历史 CHANGELOG/版本历史注记）不再出现理论课/微专业/训练营/三类学员、Studio 学员上课端、实践页、众包任务等旧口径；Lite 状态为正式 `v0.7.3`。
- [ ] 4. **按需修复**：只修阻塞项（断链、错口径、构建失败、页面 404），不扩内容范围。
- [ ] 5. **发布**：`docs/CHANGELOG.md` 加 `[0.1.0-beta.2]`；tag `docs/v0.1.0-beta.2`；GitHub Release Pre-release；Deploy Docs 成功并线上回读。

- 出口：全页 200、链接干净、无旧口径；或确认无缺口直接进入 `rc.1`。

## 后续预发布：`docs/v0.1.0-rc.1`（冻结，需发令）

- [ ] 1. 内容冻结：不再新增/改写内容，只收阻塞缺陷（断链、构建失败、错口径）。
- [ ] 2. 全量回归：MyST 构建、toc 与站内链接检查、关键页面线上回读；对照 ROADMAP `v0.1.0` 出口逐项确认。
- [ ] 3. 定版与发布：`docs/CHANGELOG.md` 加 `[0.1.0-rc.1]`；tag `docs/v0.1.0-rc.1`；GitHub Release Pre-release；Deploy Docs 成功并回读。

- 出口：无未处理阻塞、构建/部署/线上一致，交 `docs/v0.1.0` 正式版（按 ROADMAP 执行，正式 tag 需用户发令）。

## 后续预发布候选：`docs/v0.2.0-alpha.1`（暂不启动）

- 触发：provider `v0.6.2` / lite `v0.7.4` 的 R3「我的作品」与账号映射，或 Studio 页面/契约变化实际发布后再开批次；只同步已成立内容，不提前写未成立设计。
