# qtclass-lite TODO（执行任务单）

> 配套 [`ROADMAP.md`](ROADMAP.md) 与仓根 [`../../TODO.md`](../../TODO.md)。只细化建议版 **`v0.7.3`**；
> 版本号/tag/部署由用户拍板，**未发令前不改 `package.json` 的 `version`、CHANGELOG 版本节，不打 `lite/v0.7.3` tag**。
> 一次派一个可独立验收的勾选组；先做数据/工具层，再做页面与接线。

## 当前基线

- React 19 + react-router-dom 7 + SWR；路由唯一来源 `src/routes.ts`（课程 `/`、学习 `/learning`、我的 `/mine`），`TabBar` 按 `isTabPath` 显隐。
- 内容经 `ContentGate` 拉 `GET /content` v4；`Learning.tsx` 已有「我的班 + `ClassPlan` 课时进度」，`useEnrollments()` 提供报名名单。
- 测试约 120 个（Vitest + Testing Library），`npm run lint && npm test && npm run build` 当前绿。
- 学习云同款前端可参考：`domains/quanttide-learn/apps/qtcloud-learn/src/lite/src/`（`PortfolioPage.tsx`、`contentFetch.ts`、`WorkCard.tsx`），**只移植纯前端模式，不跨仓 import、不带凭据**。

---

## 组 A：数据服务与重试工具（可独立单测，先做）

- [ ] A1 新增 `src/services/portfolios.ts`：定义 `Portfolio` 类型（`id/learnerId/classId/className/title/note/state/slug/learnerSlug/hostedUrl/contentKind/linkStatus/url`，与 qtclass provider 代理投影一致；若 provider 直接透传学习云 snake_case，则在该层做 snake→camel 映射并集中一处）。
- [ ] A2 基址选择：复用 `CONTENT_API_BASE_URL`（`services/content.ts`）拼 `/portfolios`、`/learners/...`；当 `import.meta.env.QTCLOUD_LEARN_API_BASE_URL`（经 vite `injectEnv` 映射，**不要写 `VITE_` 前缀**）存在时直连学习云。
- [ ] A3 `listPortfolios(signal)` / `getPortfolio(learnerSlug, workSlug, signal)` / `contentURL(p)`：统一错误类型 `PortfolioError`（带 `status`），非 2xx 抛错供页面重试。
- [ ] A4 新增 `src/services/contentFetch.ts`：移植学习云 `fetchContentWithRetry`（429/502/503/504 + `TypeError` 网络错，3 次，退避 500/1000ms，尊重 `AbortSignal`）；404/400 不重试。
- [ ] A5 单测：基址二选一、URL 编码、snake/camel 映射；`contentFetch` 首次 502 二次 200、404 不重试、abort 立即终止（用 fake timers 或直接 mock setTimeout）。
- **验收**：`npx vitest run src/services` 全绿；不依赖真实网络。

## 组 B：渲染组件（依赖 A，可在夹具数据下开发）

- [ ] B1 新增 `src/components/PortfolioFrame.tsx`：按 `contentKind` 分派——
  - `html`：`fetchContentWithRetry(hostedUrl)` → 解析开场页 `location.href="x.html"`/meta refresh（≤3 跳）→ 注入 `<base href>` → 沙箱 iframe `srcDoc`（`allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-downloads allow-popups`，参考学习云）；
  - `image`：fetch → `blob:` URL 的 `<img>`，卸载 `revokeObjectURL`；
  - `video`：fetch → blob `<video controls playsInline>`；
  - 空 `hostedUrl` / `linkStatus==='dead'` / 加载失败：占位卡 + 原始 `url`（`target=_blank rel=noopener`）+ 重试按钮。
- [ ] B2 新增 `src/components/PortfolioCard.tsx`：标题、note（两行截断）、`className`、`state` 徽标（可复用学习云 `workState` 配色思路，class 命名归入 qtclass）、整卡 `Link` 到详情路由；无 slug 的作品回退外链 `<a>`。
- [ ] B3 组件测试：四种 `contentKind` 渲染、blob 回收、错误/死链回退、卡片链接 href。
- **验收**：`npx vitest run src/components/Portfolio*` 绿；可用夹具在 Storybook/手动挂载看样式（本仓无 storybook 则用临时 preview）。

## 组 C：页面与路由接线（依赖 B）

- [ ] C1 `src/routes.ts` 加：`portfolioGallery: '/learning/works'`、`portfolioDetail: '/learning/works/:learnerSlug/:workSlug'`，并导出 `portfolioDetailPath(l,w)`；确认 `isTabPath` 仅精确匹配三个 Tab 根，新路径自动隐藏 TabBar。
- [ ] C2 新增 `src/pages/PortfolioGallery.tsx`：`useEffect` + `listPortfolios`（或 SWR，key 稳定），按 `className/classId` 分组、班级/学员筛选（筛选先用本地 state，不引路由 query 库），顶部返回 `/learning`；加载/错误/空态。
- [ ] C3 新增 `src/pages/PortfolioDetail.tsx`：用 `useParams` 取 slug，`getPortfolio` 取档案（失败可回退从 `listPortfolios` 缓存找），渲染标题/班级/状态 + `PortfolioFrame` + 原始出处；返回 `/learning/works`。
- [ ] C4 改 `src/pages/Learning.tsx`：在页面内（建议「我的班」区块之后）新增「学员作品」分区：横向/网格展示前若干件 `PortfolioCard` + 「查看全部 →」`Link to={ROUTE_PATHS.portfolioGallery}`；数据用 `listPortfolios` 独立 SWR/state，**不阻塞**既有 `ClassPlan`；未登录也加载公开作品。
- [ ] C5 `src/App.tsx` 加两条 `<Route>`（`/learning/works`、`/learning/works/:learnerSlug/:workSlug`），放进 `ContentGate` 内；确认 `AppBar` 标题/返回在压入页表现正常（必要时让 `AppBar` 对这两条路径显示返回）。
- [ ] C6 页面测试：Gallery 分组渲染与筛选、Detail 取参渲染 `PortfolioFrame`、Learning 出现作品分区与「查看全部」href、点击卡片进详情；扩展 `Learning.test.tsx` 时 mock `services/portfolios`。
- **验收**：`npm test` 全绿（旧 120 + 新增，数量只增不减；若有旧测试因路由表快照失败，按新路由更新断言并在提交说明列出）。

## 组 D：样式、窄屏与真浏览器验收

- [ ] D1 在 `src/App.css`（或 `index.css`）加作品集网格/卡片/详情样式，复用既有 CSS 变量；桌面多列、≤560px 单列；底部留 `TabBar` 高度的安全间距（Gallery 是压入页无 TabBar，但 Learning 内嵌分区在 Tab 页需避让）。
- [ ] D2 `npm run lint && npm run build`（含 `tsc -b`）干净；`npm run preview` 起本地。
- [ ] D3 浏览器 390×844 实测：`/learning` 作品分区 → 查看全部 → 班级筛选 → 进 `lianliankan-onet` 游戏可玩 → 进一张图片作品可见 → 返回路径正确；深链 `/learning/works/lijiehan/lianliankan-onet` 直接刷新不白屏。
- [ ] D4 模拟 502（devtools/拦截或 mock）验证自动重试与错误卡；验证无横向溢出、长标题/长 note 不破版。
- **验收**：截图/录屏留档（可存 `tests/screenshots/` 或报告），真实浏览器通过而非只看 jsdom。

## 组 E：发版（需用户发令）

- [ ] E1 更新 `src/lite/CHANGELOG.md` 顶部新版本节（建议 `0.7.3`，日期与条目），`package.json` version 同步——**由用户确认版本号后再改**。
- [ ] E2 按 qtclass 仓规范提交（qtclass 是 `quanttide/qtclass` 独立仓，parent 仓以 submodule 引用；提交/推送走该仓 `.github` 与 CONTRIBUTING）。
- [ ] E3 打 `lite/v0.7.3` tag 触发 `.github/workflows/deploy-lite.yml`（`lite/*` → OSS `qtclass-lite` + CDN `lite.class.quanttide.com`），监控 run 成功。
- [ ] E4 线上回读 `https://lite.class.quanttide.com/learning/works` 与一条详情深链 200，真手机复验；CDN 刷新必要时手动 Refresh。
- [ ] E5 通知 parent 仓（`defaults/quanttide-tech` / 根仓）更新 qtclass submodule 指针——按 `repo-family-push` 三层流程，**提交推送需授权**。

## 明确不做（本版）

- 不加第四个底部 Tab、不改三 Tab 语义；不接 Gitea/不搬 token；不做写操作与「我的作品」（R3）；不重构 ContentGate/报名/支付/FAQ；不引入新的路由/状态/UI 依赖（react-router 与 SWR 已够）。
