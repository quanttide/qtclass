# qtclass 整体 ROADMAP

> 本文件是 **qtclass 应用仓（`quanttide/qtclass`）的整体版本主线与跨端节奏**；端位执行计划见
> [`src/provider/ROADMAP.md`](src/provider/ROADMAP.md) 与 [`src/lite/ROADMAP.md`](src/lite/ROADMAP.md)，
> 近端任务看板见仓根 [`TODO.md`](TODO.md)。版本号为**建议**，由用户拍板；本文不改 `package.json` / CHANGELOG 版本字段、不打 tag。

## 定位与边界（不变）

qtclass 是课堂应用的**聚合端**：provider 只聚合课程云 `qtcloud-course`、学习云 `qtcloud-learn` 与身份云 `qtcloud-auth`，
**不自持内容、不设侧车存储、不重写上游能力**；lite / studio / site 都是消费者。

学员作品（portfolio）能力的**事实源与重逻辑在学习云 qtcloud-learn**：Gitea 只读接入、`LearnArtifact` 托管字段、
`/learners/{l}/portfolios/{w}/content/{path...}` 内容端点、`srcdoc/blob` 渲染与 502 重试均已在学习云验证
（学习云 provider `v0.1.1-alpha.10`、学习云 lite `v0.1.0-alpha.15`）。qtclass 只做**聚合代理与课堂内入口**，
不搬 Gitea token / raw / 快照迁移，不复制作品源码。

## 版本主线（时间轴）

| 阶段 | 版本（建议） | 主题 | 状态 |
|:--|:--|:--|:--|
| 已发布 | provider `v0.6.0` / lite `v0.7.2` | `/content` v4 学年模型；微信式「课程 / 学习 / 我的」三 Tab；报名 / 钱包 / FAQ | 线上正式版（2026-12-23/24） |
| **R1** | provider `v0.6.1` | 聚合学习云**作品读面**：portfolio 列表 / 档案 / 内容的只读代理 | 计划中 |
| **R2** | lite `v0.7.3` | 「**学习**」Tab（对应学习云）内新增「学员作品」分区与作品档案压入页 | 计划中，依赖 R1 或学习云直连 |
| R3（可选） | provider `v0.6.2` / lite `v0.7.4` | 登录学员 ↔ 学习云 learner 身份对齐，「我的作品」 | 待账号映射 |
| 观察/收口 | `v0.6.x` / `v0.7.x` → 下一 minor | 线上观察、网关与自定义域名收口；破坏性变更进下一 minor | 待定 |

> 版本纪律：当前两端均为**已发布正式版**，新增可选字段、只读端点、页面与缺陷修复都是**兼容增量**，走 patch
> （provider `0.6.0 → 0.6.1`，lite `0.7.2 → 0.7.3`），**不因是新功能跳 minor**；删除/改名/收紧既有契约、
> 改底部三 Tab 结构等破坏性变更才进下一 minor（`provider 0.7.0` / `lite 0.8.0` 或统一的下一产品线版本，由用户定）。

## R1 + R2 调用链（目标形态）

```
学员手机（lite.class.quanttide.com）
  底部「学习」Tab ── 新增「学员作品」分区（对应学习云）
        │  点击作品卡（压入页，隐藏 TabBar）
        ▼
qtclass-lite  services/portfolios.ts
        │  GET /qtclass/portfolios、/qtclass/learners/{l}/portfolios/{w}[/content/...]
        ▼
API 网关 api.quanttide.com/qtclass/*  ── 新增 3 条只读路由（跨仓生产变更，另发令）
        ▼
qtclass-provider（聚合层，internal/learn 客户端扩展）
        │  透传 GET /qtcloud-learn/...（60s 缓存 + 陈旧降级；内容流透传 Content-Type/CORS）
        ▼
qtcloud-learn provider（作品事实源）── Gitea quanttide-class raw（token 只在学习云）
```

**降级路径（网关路由未登记时）**：lite 可经构建变量 `QTCLOUD_LEARN_API_BASE_URL` 直连
`https://api.quanttide.com/qtcloud-learn`（学习云已开 CORS 与重试），R2 不必被 R1 的网关发布阻塞；
但默认生产形态仍走 qtclass 同源网关，避免课堂站跨域与上游域名耦合。

## 跨端协作与依赖

- **provider 先行或并行**：R1 提供同源聚合端点；若网关路由未批，R2 用学习云直连基址先行验收，路由补齐后切回同源。
- **网关是跨仓动作**：路由正本在 `categories/quanttide-platform/scripts/api-gateway/deploy.sh`，
  新增 `/qtclass/portfolios` 等属于生产网关变更，**需用户另发令**，不在本规划自动执行范围。
- **不重复建设**：学习云已有的 Gitea 接入、内容端点、`contentFetch` 重试、`srcdoc/blob` 渲染是「同款正本」；
  qtclass provider 侧只做 HTTP 代理与 DTO 投影，lite 侧可移植**纯前端**的重试/渲染模式（不含任何凭据）。
- **账号对齐（R3）前置未就绪**：学习云学员尚无账号，历史 `learner_id` 与身份云 `sub` 只在报名链路上部分对齐；
  「我的作品」在映射建立前不做，本期只做公开作品集与按班级/学员浏览。

## 跨版本纪律

- 版本号、tag、生产 `terraform apply`、网关与 CDN 变更一律由用户拍板；规划落盘只做本地提交，不推送。
- 每个版本段须能独立验收：provider 看 `go test ./...` 与线上只读端点；lite 看 `npm test`（现有 120 测试不回归）、
  `npm run build`、390px 真浏览器点玩。
- 只读边界：本期作品集不引入任何写操作（不评论、不提交、不点赞）；写能力归后续且须走学习云/对应域。
- 存储隔离：qtclass 仍无自有存储；代理内容不落盘、不缓存作品字节（仅元数据可沿用 60s 内存缓存）。
