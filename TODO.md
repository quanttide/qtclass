# qtclass TODO（整体晋级看板）

> 配套整体 [`ROADMAP.md`](ROADMAP.md)。本文件是给负责人看的**跨端节奏看板**；端位可执行任务单在
> [`src/provider/TODO.md`](src/provider/TODO.md) 与 [`src/lite/TODO.md`](src/lite/TODO.md)。
> 勾选只代表规划项，不等于已发版；版本号、tag、生产 apply、网关/CDN 变更由用户拍板。

## 当前基线（2026-12-28）

- provider `v0.6.0`（正式）：`/content` v4 学年模型，聚合课程云 + 学习云，无自有存储；CHANGELOG 顶 `[Unreleased]`。
- lite `v0.7.2`（正式）：微信式「课程 / 学习 / 我的」三 Tab，120 测试；`src/pages/Learning.tsx` 是「我的班 + 课时进度」。
- 学习云侧已就绪：`qtcloud-learn` provider `v0.1.1-alpha.10`、学习云 lite `v0.1.0-alpha.15`，作品内容端点与重试/渲染经线上验收。
- qtclass 仓当前**无** ROADMAP/TODO（本批新建）；tag 已发到 `provider/v0.6.0`、`lite/v0.7.2`。

## 阶段看板

### R1 — provider `v0.6.1`（作品读面聚合，建议 patch）

- [ ] `internal/learn` 客户端扩展 portfolio DTO 与 `GetPortfolio` / `ListPortfolios` / `ProxyContent`（复用 60s 缓存、陈旧降级、错误映射）。
- [ ] 新增只读路由：`GET /portfolios`、`GET /learners/{learnerSlug}/portfolios/{workSlug}`、`GET /learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}`。
- [ ] 内容代理透传 `Content-Type` / `Cache-Control` / `Access-Control-Allow-Origin` 与上游错误码；**不缓存作品字节、不落盘**。
- [ ] `go test ./...` + `go vet ./...`，补代理/错误映射/缓存测试。
- [ ] **跨仓阻塞项（另发令）**：API 网关 `categories/quanttide-platform/scripts/api-gateway/deploy.sh` 登记 3 条 `/qtclass/...` 路由并部署。
- 升段判据：直打 qtclass FC 三端点返回 200，内容字节/类型与学习云上游一致；`go test` 全绿。

### R2 — lite `v0.7.3`（学习 Tab 内「学员作品」，建议 patch）

- [ ] `services/portfolios.ts`：默认走 qtclass 同源 `/qtclass`，支持 `QTCLOUD_LEARN_API_BASE_URL` 直连降级；移植 `contentFetch` 的 502/503/504 重试（纯前端，无凭据）。
- [ ] `Learning.tsx` 内新增「学员作品」分区（班级/作品卡），**不新增底部 Tab、不改三 Tab 路由结构**。
- [ ] 新增压入页 `PortfolioGallery`（可选班级/学员筛选）与 `PortfolioDetail`（`srcdoc`/blob 渲染、开场页跳转解析、死链/空态回退）；在 `routes.ts` 加路径并纳入「压入页隐藏 TabBar」。
- [ ] 作品卡/详情测试 + 现有 120 测试不回归；`npm run lint && npm test && npm run build`。
- [ ] 390×844 真浏览器：从「学习」Tab 点进作品、游戏/图片可见可交互、返回正常、无横向溢出。
- 升段判据：线上 `lite.class.quanttide.com` 学习 Tab 可见作品区，至少一件 HTML 作品与一件图片作品验收通过。

### R3 — 账号对齐（可选，建议 `v0.6.2` / `v0.7.4`）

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

- [ ] **版本号**：是否采用建议的 provider `v0.6.1`、lite `v0.7.3`；tag 与发版时间。
- [ ] **网关变更**：是否授权在 `api-gateway/deploy.sh` 增加并部署 3 条 qtclass 作品路由（跨仓生产）。
- [ ] **R2 数据基址**：默认等 qtclass 同源网关（R1），还是先用 `QTCLOUD_LEARN_API_BASE_URL` 直连学习云发布 lite。
- [ ] **R3 时机**：学员账号/身份映射是否排入下一迭代；在此之前「我的作品」不做。
