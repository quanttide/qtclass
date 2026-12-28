# qtclass TODO（按发布版本组织的整体看板）

> 配套整体 [`ROADMAP.md`](ROADMAP.md)。本文件是跨端**发布列车**看板：每个版本段对应一对可独立发布的端位版本；
> 端位内部按版本分解的执行任务见 [`src/provider/TODO.md`](src/provider/TODO.md) 与 [`src/lite/TODO.md`](src/lite/TODO.md)。
> 版本号 **provider `v0.6.1` / lite `v0.7.3` 已经用户确认**；勾选代表规划/进度，不等于已发布；tag、生产 apply、网关/CDN、推送由用户发令。

## 版本列车总览

| 发布列车 | provider | lite | 主题 | 状态 |
|:--|:--|:--|:--|:--|
| 已发布基线 | `v0.6.0` | `v0.7.2` | `/content` v4；三 Tab；报名/钱包/FAQ | 线上正式版 |
| **当前列车** | **`v0.6.1`** | **`v0.7.3`** | 学习 Tab 内学员作品：provider 只读代理 + lite 作品集/详情 | **待开发 → 测试 → 待授权发布** |
| 候选列车 | `v0.6.2` | `v0.7.4` | 登录学员「我的作品」/ 身份映射（R3） | 候选，依赖账号体系 |

## 当前发布列车看板：provider `v0.6.1` + lite `v0.7.3`

> 端位逐步任务（含文件/函数级分解、门禁与发版命令）以两份端位 TODO 为准；本节只保留跨端顺序与验收。

### 列车第 1 站 · provider `v0.6.1`：作品读面聚合（端位任务见 `src/provider/TODO.md`）

- [ ] `internal/learn` 客户端扩展 portfolio DTO 与 `GetPortfolio` / `ListPortfolios` / `ProxyContent`（复用 60s 缓存、陈旧降级、错误映射）。
- [ ] 新增只读路由：`GET /portfolios`、`GET /learners/{learnerSlug}/portfolios/{workSlug}`、`GET /learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}`。
- [ ] 内容代理透传 `Content-Type` / `Cache-Control` / `Access-Control-Allow-Origin` 与上游错误码；**不缓存作品字节、不落盘**。
- [ ] `go test ./...` + `go vet ./...`，补代理/错误映射/缓存测试。
- [ ] **跨仓阻塞项（另发令）**：API 网关 `categories/quanttide-platform/scripts/api-gateway/deploy.sh` 登记 3 条 `/qtclass/...` 路由并部署。
- 升段判据：直打 qtclass FC 三端点返回 200，内容字节/类型与学习云上游一致；`go test` 全绿。

### 列车第 2 站 · lite `v0.7.3`：学习 Tab 内「学员作品」（端位任务见 `src/lite/TODO.md`）

- [ ] `services/portfolios.ts`：默认走 qtclass 同源 `/qtclass`，支持 `QTCLOUD_LEARN_API_BASE_URL` 直连降级；移植 `contentFetch` 的 502/503/504 重试（纯前端，无凭据）。
- [ ] `Learning.tsx` 内新增「学员作品」分区（班级/作品卡），**不新增底部 Tab、不改三 Tab 路由结构**。
- [ ] 新增压入页 `PortfolioGallery`（可选班级/学员筛选）与 `PortfolioDetail`（`srcdoc`/blob 渲染、开场页跳转解析、死链/空态回退）；在 `routes.ts` 加路径并纳入「压入页隐藏 TabBar」。
- [ ] 作品卡/详情测试 + 现有 120 测试不回归；`npm run lint && npm test && npm run build`。
- [ ] 390×844 真浏览器：从「学习」Tab 点进作品、游戏/图片可见可交互、返回正常、无横向溢出。
- 升段判据：线上 `lite.class.quanttide.com` 学习 Tab 可见作品区，至少一件 HTML 作品与一件图片作品验收通过。

### 候选列车 · provider `v0.6.2` / lite `v0.7.4`：账号对齐（R3）

- [ ] 登录学员 ↔ 学习云 `learner_id`/slug 映射（依赖身份云与学习云账号体系）。
- [ ] 「我的」或「学习」Tab 内新增「我的作品」；未映射时只展示本机选择身份或公开作品集。
- 升段判据：登录学员能看到本人作品，换号/退出自然切 key；不把学员↔账号映射硬编码进前端。

### 收口 — 观察期与下一 minor

- [ ] 线上观察：作品内容 502/冷启动、网关路由、CDN/尾斜杠深链、移动端性能。
- [ ] FC 默认域名 `Content-Disposition: attachment` 的根治方案（自定义域名）在学习云/平台侧推进；qtclass 经网关同源代理可规避浏览器直连 FC。
- [ ] 破坏性候选（改底部三 Tab、删旧兼容、收紧契约）统一进下一 minor，不在 `0.6.x`/`0.7.x` patch 做。

## 阻塞缺陷口径（任一存在则不发版/不验收）

1. 作品内容经 qtclass 同源网关稳定 502/504 且无重试与错误回退；
2. 代理把学习云 token、Gitea 凭据或内部字段暴露到浏览器；
3. lite 现有登录/报名/课时进度/钱包/FAQ 任一主链回归，或测试数下降且无说明；
4. 作品卡出现未授权学员/作品（公开范围以学习云 `quanttide-class` limited 组织与课程方确认为准）。

## 待定（需用户拍板）

- [x] **版本号**：已确认 provider `v0.6.1`、lite `v0.7.3`；待发令打 tag 与发版时间。
- [ ] **发版授权**：是否现在开始写代码并在本地验收；tag/CI 部署/推送 qtclass 需一次发布授权。
- [ ] **网关变更**：是否授权在 `api-gateway/deploy.sh` 增加并部署 3 条 qtclass 作品路由（跨仓生产）。
- [ ] **lite 数据基址**：默认等 qtclass 同源网关（provider `v0.6.1`），还是先用 `QTCLOUD_LEARN_API_BASE_URL` 直连学习云发布 lite。
- [ ] **R3 时机**：学员账号/身份映射是否排入下一候选列车 `v0.6.2`/`v0.7.4`；在此之前「我的作品」不做。
