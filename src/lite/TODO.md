# qtclass-lite TODO（按预发布版本组织）

> 配套 [`ROADMAP.md`](ROADMAP.md) 与仓根 [`../../TODO.md`](../../TODO.md)。本文件以**预发布版本**为一级组织：
> 当前只把 **`v0.7.3-alpha.1`** 写成可执行细单；后续 `alpha.N` 为候选批次（范围+验收），`beta/rc/正式` 列晋级与发布动作。
>
> **目标正式版 `v0.7.3` 已确认**（当前线上为 `v0.7.2`）。2026-12-28 起：**alpha/beta 预发布批次完成本地门禁后默认发布并验证，不再逐批请示**；
> `rc/正式 tag`、生产 terraform/CDN 变更、submodule 推送仍需用户发令。已发 alpha 不覆盖不重打，新批次递增 `alpha.N+1`。
> 作品线**直连学习云**，不依赖 qtclass provider 代理（见仓根 [`../../TODO.md`](../../TODO.md) 方向调整）。

## 版本线

| 版本 | 性质 | 主题 | 状态 |
|:--|:--|:--|:--|
| `lite/v0.7.2` | 正式（已发布） | ContentGate 保外壳；FAQ；课时/报名/钱包主链（约 120 测试） | 线上基线 |
| `lite/v0.7.3-alpha.1` | 预发布 | `services/portfolios` + `contentFetch` 重试 + 单测 | **已发布**（run 52299691169） |
| `lite/v0.7.3-alpha.2` | 预发布·候选批 | `PortfolioFrame`/`PortfolioCard` 组件 + 测试 | 候选 |
| `lite/v0.7.3-alpha.3` | 预发布·候选批 | 学习 Tab 分区 + Gallery/Detail 页面/路由 + 页面测试 | 候选 |
| `lite/v0.7.3-beta.1 → rc.1 → v0.7.3` | 晋级/正式 | 真浏览器、回归、发布 | 未开始 |
| `lite/v0.7.4`（候选列车） | 正式线候选 | 登录学员「我的作品」（R3） | 依赖账号体系 |

**目标版本范围（整个 `v0.7.3` 列车）**：在现有三 Tab 外壳下，于「学习」Tab 内部新增「学员作品」分区、Gallery 与 Detail 两个压入页；移植学习云已验证的重试/`srcdoc`/blob 模式。**不加底部 Tab、不改三 Tab 语义、不接 Gitea。**

**数据基址（2026-12-28 最终：默认 qtclass 集成，直连仅降级）**：作品列表/档案/内容**默认走 qtclass provider 稳定接口**（`services/portfolios.ts` 的 `bases.qtclass`，由 `QTCLASS_API_BASE_URL` 决定，生产 `https://api.quanttide.com/qtclass`，对应 provider `v0.6.1`）。仅本地开发或网关/provider 未就绪时，用构建注入 `QTCLOUD_LEARN_API_BASE_URL` **临时直连学习云**（`bases.directLearn`）降级：`/portfolios` 404 回退 `/artifacts`+`/learners` join，内容走学习云 FC 直连 + srcdoc/blob。**跨服务正式契约是 qtclass `/portfolios`，不是直连。**

---

# `lite/v0.7.3-alpha.1`：数据服务 + 重试工具（✅ 已发布并验证）

> 发布：tag `lite/v0.7.3-alpha.1`；Deploy Lite run `52299691169` success。
> 线上 `https://lite.class.quanttide.com/` 200，新 bundle `assets/index-ZW_lg6Sc.js`（CI 注入环境变量，哈希与本地不同）。本批 services 尚未被页面引用，tree-shaking 后线上包无新页面行为，符合 alpha.1 边界。

> 迭代上限：**只做 `src/services` 与单测**，不写组件/页面、不改路由、不发版。完成判据＝勾选全绿 + 本地提交（不推送）。

## 任务

- [x] 1. 新增 `src/services/portfolios.ts`：`Portfolio` 类型（`id/learnerId/classId/className/title/note/state/slug/learnerSlug/hostedUrl/contentKind/linkStatus/url`）。
- [x] 2. 集中做 **snake_case → camelCase** 映射：qtclass provider 透传学习云字段（`learner_id/class_name/content_kind/...`），映射只留在这一层，组件一律用 camel 类型。
- [x] 3. 基址选择：默认 qtclass 同源（`resolveBases` 由 `QTCLASS_API_BASE_URL`/`CONTENT_API_BASE_URL` 解析 origin 推导 `/qtcloud-learn`）；显式 `QTCLOUD_LEARN_API_BASE_URL`（经 vite `injectEnv` 映射，**不带 `VITE_` 前缀**）时直连学习云。
- [x] 4. 导出 `listPortfolios(signal?)`、`getPortfolio(learnerSlug, workSlug, signal?)`、`parsePortfolio/resolveBases` 与 `class PortfolioError extends Error { status?:number }`；非 2xx 抛 `PortfolioError`。
- [x] 5. 新增 `src/services/contentFetch.ts`：移植学习云 `fetchContentWithRetry(input, init?, attempts=3)`——对 `429/502/503/504` 与 `TypeError` 网络错重试，退避 `500ms*(attempt+1)`，尊重 `AbortSignal`；`400/401/403/404` 立即返回；重试前 cancel body，abort 用一次性监听清理 timer。
- [x] 6. 单测（Vitest，`portfolios.test.ts` 10 例、`contentFetch.test.ts` 4 例）：
  - `resolveBases` 默认/直连/缺省三分支；`parsePortfolio` 全字段与缺 `class_name` 回退；
  - `listPortfolios` 直连 `/artifacts` 并 join `/learners` 补 `learnerSlug`；学员目录 500 时作品仍返回；
  - `getPortfolio` 两级 slug 路径；
  - `contentFetch` 首次 502→200 共 2 次、404 不重试、连续 503 到 attempts 返回末响应、已 abort 不发请求。

## 批次验收（alpha.1 出口判据）

```bash
cd src/lite
npx vitest run src/services   # 8 files / 46 tests passed（含既有 services）
npm run lint                  # 干净
npm run build                 # tsc -b + vite build 通过
```

- [x] 新增 12 个测试全绿；全量 `npm test` = **21 files / 132 tests passed**（旧约 120 + 新增 12，无回归）；`npm run build` 通过。
- [x] 本地提交 `df087a9`；**未推送、未打 tag**，发 `lite/v0.7.3-alpha.1` 需用户另发令。

---

# 后续预发布批次（候选，仅范围与验收）

## `lite/v0.7.3-alpha.2`（✅ 已发布）：渲染组件

> 实际落在 `src/components/portfolio/`：`PortfolioFrame.tsx`（html `fetchResolvedHtml` ≤3 跳 + 注入 `<base>` + 沙箱 srcDoc；image/video fetch→blob + 卸载 revoke；死链/无托管/失败占位+原始出处+key 重挂载重试）、`PortfolioCard.tsx`（两级 slug 走站内 `Link`，缺 slug 回退新标签外链）、`portfolioFrameUtils.ts`/`portfolioRoutes.ts`（纯函数独立文件）、配套 `.portfolio*` 样式（iframe `min(72dvh,640px)`/手机 `70dvh`）。
> 测试：新增 15 个组件用例；全量 **23 files / 147 tests** 通过，`npm run lint` 干净、`tsc -b && vite build` 成功；版本 `0.7.3-alpha.2`（package.json + lock + CHANGELOG）。
> 发布：commit `0aecfd9`，tag `lite/v0.7.3-alpha.2`，Deploy Lite run `52314669285` success；线上 `https://lite.class.quanttide.com/` index 含 `0.7.3-alpha.2`、bundle `assets/index-B5-3Vl5u.js` 200。组件待 alpha.3 挂到学习 Tab/路由后在页面可见。

## `lite/v0.7.3-alpha.3`（✅ 已发布）：学习 Tab 分区 + 页面/路由

> 落在：`routes.ts` 增加 `portfolioGallery:'/learning/works'`、`portfolioDetail:'/learning/works/:learnerSlug/:workSlug'` 与 `portfolioDetailPath`（`components/portfolio/portfolioRoutes.ts` 并入删除）；`AppBar` 深链返回详情→作品集、作品集→学习；新增 `pages/PortfolioGallery.tsx`（班级/类型筛选进 URL、加载骨架、筛选空态、失败重试）与 `pages/PortfolioDetail.tsx`（`getPortfolio`+`PortfolioFrame`+原始出处/重试/404 空态）；新增 `components/portfolio/PortfolioSection.tsx` 挂进 `Learning.tsx`（最多 6 张 + 查看全部，独立取数、段内降级）；`App.tsx` 内容闸门按页注入，作品两页与学习页作品分区不经过 `ContentGate`，学习页闸门只套「我的班」段。
> 发布：commit `33ab4e0`，tag `lite/v0.7.3-alpha.3`，Deploy Lite run `52325659834` success；线上 `https://lite.class.quanttide.com/` index 含 `0.7.3-alpha.3`、bundle `assets/index-tut3wgw9.js` 200。
> 线上验证（真浏览器）：`/learning` 我的班装载后显示公开作品分区（6 卡 + 查看全部）；`/learning/works` 17 卡、无 TabBar、`AI创意班` chip → `?class=ai-creative-1`（6 卡），再加类型 → `?class=ai-creative-1&kind=html`（2 卡）；深链作品集点 ← 回 `/learning`；点连连看 → `/learning/works/lijiehan/lianliankan-onet`，档案 200、`hosted_url` 指向学习云 FC 内容（首次 22s 冷启动后 `srcdoc` 47831 字节，iframe 内 `连连看 / 得分 / 第 1 关` 可玩），作品集/详情页 TabBar 隐藏。
> 网关：`qtclass-portfolios`、`qtclass-portfolio-get` 两条路由登记到 `api-gateway/deploy.sh`（平台仓 commit `4fd9250`）并部署，`https://api.quanttide.com/qtclass/portfolios` 与 `/qtclass/learners/lijiehan/portfolios/lianliankan-onet` 公网均 200。注：`deploy.sh` 全量比对在无关路由 `qtcloud-execute-lists` 漂移更新处 exit 1（新路由在本步骤之前已完成发布，公网已生效）。

---

# Beta → RC → 正式（晋级与发布动作）

## `lite/v0.7.3-beta.1`（✅ 已发布）：闭环 + 窄屏真浏览器

- [x] 版本 `0.7.3-beta.1`（package.json + lock）+ CHANGELOG 条目，打并推 `lite/v0.7.3-beta.1`，监控 `deploy-lite.yml`。
- [x] 样式：作品网格/卡片/详情与 `.portfolio*` 样式已就位；≤560px 单列，Tab 页滚到底时最后作品卡与 TabBar 间隙 80px（`.liteMain` 底部留白 5rem 生效）。
- [x] 390×844 真浏览器线上实测（页面为 alpha.3 线上 bundle）：`/learning` 作品分区（6 卡 + 查看全部）→ `/learning/works` 17 卡 → 班级筛选 `AI编程班`（11 卡）→ `连连看 ONET` 可玩（`srcdoc` 47831、文档标题一致）→ 类型 `图片` 4 卡 → `四格漫画 · 展示，而非告知` 图片载入（1800×1540）→ 返回链正常；深链 `/learning/works/lijiehan/lianliankan-onet` 刷新不白屏；首次 `/portfolios` 502 出错误卡与「重新加载」，重试恢复 17 卡；全程无横向溢出；截图留档 `data/report/hermes/assets/2026-12-28-qtclass-lite-beta1/`。
- **Beta 出口**：功能闭环、真浏览器通过、无阻塞缺陷 ✅

> 发布：commit `bc6d908`，tag `lite/v0.7.3-beta.1`，Deploy Lite run `52328041574` success；线上 index 含 `0.7.3-beta.1`、bundle `assets/index-tut3wgw9.js` 200；`/learning/works` 与深链 `/learning/works/lijiehan/lianliankan-onet` 均 200。

## `lite/v0.7.3-rc.1`：冻结 + 全量回归

- [ ] 发 `rc.1`，只修阻塞缺陷（必要时 `rc.2`）；全量 `npm run lint && npm test && npm run build`；跑仓 `tests/provider-lite-e2e.sh`（若覆盖 lite）。
- [ ] 与 provider 列车对齐：默认 qtclass 同源 `/qtclass`（provider `v0.6.1-rc` 的 `/portfolios` 与 content 已就绪）；本地/网关未就绪才用 `QTCLOUD_LEARN_API_BASE_URL` 直连学习云临时降级。
- [ ] 线上预发/CDN 回读 + 真机复验；CHANGELOG/文档对齐。

## `lite/v0.7.3`：正式发布

- [ ] 先同步 lock：`package-lock.json` 顶层版本当前停在 `0.6.1`（与 package.json `0.7.2` 已不一致），运行 `npm install --package-lock-only`，使 package.json 与 lock 均为 `0.7.3`。
- [ ] CHANGELOG 出 `## [0.7.3] - <日期>`（Added 学习 Tab 作品分区、Gallery/Detail、重试/渲染；Fixed 无）；提交推送 `quanttide/qtclass`。
- [ ] 打并一条一推 tag `lite/v0.7.3`，监控 `.github/workflows/deploy-lite.yml`（`lite/*` → OSS `qtclass-lite` + CDN `lite.class.quanttide.com`）成功。
- [ ] 线上回读 `https://lite.class.quanttide.com/learning/works` 与一条详情深链 200，真机复验，必要时刷新 CDN 目录。
- [ ] 按 `repo-family-push` 更新 parent 仓（`defaults/quanttide-tech`）与根仓 qtclass submodule 指针（推送需授权）。

**版本完成判据**：G3 全量门禁绿 + Beta 真浏览器通过 + `lite/v0.7.3` CI 成功 + 线上回读/手机复验通过。

---

# `lite/v0.7.4`（候选列车）：我的作品（R3）

- 依赖身份云 `sub` ↔ 学习云 `learner_id`/slug 映射；登录后在「学习」Tab 加「我的作品」，换号/退出自然切换 SWR key；未映射时展示本机选择身份或公开作品集，不硬编码对照表。版本号与预发布序列待用户确认后另立 TODO。

## 已发布基线 / 明确不做

- `lite/v0.7.2`（2026-12-24）详见 [`CHANGELOG.md`](CHANGELOG.md)；历史版本不在此重复分解。
- 本列车不加第四个底部 Tab、不改三 Tab 语义；不接 Gitea/不搬 token/不把作品文件放进 `public/`；不做作品写操作与「我的作品」（R3 归 `v0.7.4`）；不重构 ContentGate、报名、支付、FAQ；不新增路由/状态/UI 依赖（react-router 与 SWR 已够）。
