# qtclass-lite TODO（按发布版本分解）

> 配套 [`ROADMAP.md`](ROADMAP.md) 与仓根 [`../../TODO.md`](../../TODO.md)。本文件以**发布版本**为一级组织：
> 每个版本段 = 发布范围 + 按实现顺序分解的任务 + 发布门禁 + 发版/线上回读。
> 版本号 **`v0.7.3` 已经用户确认**；但在用户发令前不改 `package.json`/CHANGELOG 版本节、不打 tag、不部署。

## 版本线

| 发布版本 | 主题 | 状态 |
|:--|:--|:--|
| `lite/v0.7.2` | ContentGate 保留外壳；FAQ 只读页；课时/报名/钱包主链 | 已发布（线上基线，约 120 测试） |
| **`lite/v0.7.3`** | 「学习」Tab 内新增**学员作品**分区、作品集与作品详情压入页 | **当前待开发 → 测试 → 待授权发布** |
| `lite/v0.7.4`（候选） | 登录学员「我的作品」（R3 账号对齐） | 候选 |

---

# `lite/v0.7.3`：学习 Tab 内的学员作品（只读）

**发布范围**：在现有三 Tab 外壳下，于「学习」Tab 内部增加作品入口；新增作品集 Gallery 与作品 Detail 两个压入页；
移植学习云已验证的重试/`srcdoc`/blob 渲染模式。**不新增底部 Tab、不改三 Tab 语义、不接 Gitea。**
**数据基址**：默认 qtclass 同源 `/qtclass`（依赖 provider `v0.6.1`）；网关未就绪时用 `QTCLOUD_LEARN_API_BASE_URL` 直连学习云降级。

## 阶段 1 · 数据服务与重试工具（可独立单测）

- [ ] 1.1 新增 `src/services/portfolios.ts`：`Portfolio` 类型（`id/learnerId/classId/className/title/note/state/slug/learnerSlug/hostedUrl/contentKind/linkStatus/url`）；若消费 qtclass 透传的学习云 snake_case，集中在该层做 snake→camel。
- [ ] 1.2 基址选择：复用 `CONTENT_API_BASE_URL` 拼 `/portfolios`、`/learners/...`；当构建注入 `QTCLOUD_LEARN_API_BASE_URL`（经 vite `injectEnv` 映射，**不使用 `VITE_` 前缀**）存在时直连学习云。
- [ ] 1.3 `listPortfolios(signal)`、`getPortfolio(learnerSlug, workSlug, signal)`、`contentURL(p)` 与 `PortfolioError`（带 `status`）；非 2xx 抛错供页面重试。
- [ ] 1.4 新增 `src/services/contentFetch.ts`：移植学习云 `fetchContentWithRetry`（429/502/503/504 与 `TypeError` 网络错最多 3 次，退避 500/1000ms，尊重 `AbortSignal`）；404/400 不重试。
- [ ] 1.5 单测：基址二选一、URL 编码、snake/camel 映射；`contentFetch` 首次 502 第二次 200、404 不重试、abort 终止。

**门禁 G1**：`npx vitest run src/services` 全绿，不依赖真实网络。

## 阶段 2 · 渲染组件（依赖阶段 1，可用夹具开发）

- [ ] 2.1 新增 `src/components/PortfolioFrame.tsx`，按 `contentKind` 分派：
  - `html`：`fetchContentWithRetry(hostedUrl)` → 解析开场页 `location.href="x.html"` / meta refresh（≤3 跳）→ 注入 `<base href>` → 沙箱 iframe `srcDoc`（`allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-downloads allow-popups`）；
  - `image`：fetch → `blob:` 的 `<img>`，卸载 `revokeObjectURL`；
  - `video`：fetch → blob `<video controls playsInline>`；
  - 空 `hostedUrl` / `linkStatus==='dead'` / 加载失败：占位卡 + 原始 `url`（`target=_blank rel=noopener`）+ 重试。
- [ ] 2.2 新增 `src/components/PortfolioCard.tsx`：标题、两行截断 note、`className`、`state` 徽标、整卡 `Link` 到详情；无 slug 回退外链 `<a target=_blank>`。
- [ ] 2.3 组件测试：四种 `contentKind`、blob 回收、错误/死链回退、卡片 href。

**门禁 G2**：`npx vitest run src/components/Portfolio` 全绿。

## 阶段 3 · 页面与路由接线（依赖阶段 2）

- [ ] 3.1 `src/routes.ts` 新增 `portfolioGallery: '/learning/works'`、`portfolioDetail: '/learning/works/:learnerSlug/:workSlug'` 与 `portfolioDetailPath(l,w)`；确认 `isTabPath` 对新路径返回 false（自动隐藏 TabBar）。
- [ ] 3.2 新增 `src/pages/PortfolioGallery.tsx`：`listPortfolios`（SWR 或受控 state），按 `className/classId` 分组，本地 state 做班级/学员筛选；顶部返回 `/learning`；含加载/错误/空态。
- [ ] 3.3 新增 `src/pages/PortfolioDetail.tsx`：`useParams` 取 slug，`getPortfolio` 取档案（失败可从列表缓存回退），渲染标题/班级/状态 + `PortfolioFrame` + 原始出处；返回 `/learning/works`。
- [ ] 3.4 改 `src/pages/Learning.tsx`：在「我的班」之后新增「学员作品」分区（作品卡 + 「查看全部 →」`Link to={ROUTE_PATHS.portfolioGallery}`）；独立取数，**不阻塞**既有 `ClassPlan`；未登录也加载公开作品。
- [ ] 3.5 `src/App.tsx` 在 `ContentGate` 内加两条 `<Route>`；检查 `AppBar` 在压入页的标题/返回表现（必要时对这两条路径显示返回）。
- [ ] 3.6 页面测试：Gallery 分组/筛选、Detail 取参渲染、Learning 作品分区与「查看全部」href、卡片点击进详情；扩展 `Learning.test.tsx` 并 mock `services/portfolios`。

**门禁 G3（发布前必须全绿，旧测试只增不减）**：

```bash
cd src/lite
npm run lint
npm test
npm run build     # 含 tsc -b
```

## 阶段 4 · 窄屏与真浏览器验收

- [ ] 4.1 在 `src/App.css`/`index.css` 加作品集样式，复用既有 CSS 变量；桌面多列、≤560px 单列；Learning 内嵌分区在 Tab 页避让底部 TabBar 高度。
- [ ] 4.2 `npm run preview` 起本地，390×844 实测：`/learning` 作品分区 → 查看全部 → 班级筛选 → 进入 `lianliankan-onet` 可玩 → 进入一张图片作品可见 → 返回正确。
- [ ] 4.3 深链 `/learning/works/lijiehan/lianliankan-onet` 直接刷新不白屏。
- [ ] 4.4 模拟 502/弱网验证自动重试与错误卡；检查无横向溢出、长标题/note 不破版；截图或录屏留档。

## 阶段 5 · 发布（**需用户一次授权**，按序执行）

- [ ] 5.1 先同步 `package-lock.json`：当前其顶层版本停在 `0.6.1`（与 package.json `0.7.2` 已不一致），运行 `npm install --package-lock-only`，发版时使 package.json 与 lock 都为 `0.7.3`。
- [ ] 5.2 `package.json` version → `0.7.3`；`CHANGELOG.md` 新增 `## [0.7.3] - <日期>`（Added 学习 Tab 作品分区、Gallery/Detail、重试渲染；Fixed 无）。
- [ ] 5.3 按 qtclass 仓规范提交并推送 `quanttide/qtclass`。
- [ ] 5.4 打并推送 tag `lite/v0.7.3`，触发 `.github/workflows/deploy-lite.yml`（`lite/*` → OSS `qtclass-lite` + CDN `lite.class.quanttide.com`），监控 run 成功。
- [ ] 5.5 线上回读 `https://lite.class.quanttide.com/learning/works` 与一条详情深链 200，真手机复验；必要时刷新 CDN 目录。
- [ ] 5.6 发布后按 `repo-family-push` 三层流程更新 parent 仓（`defaults/quanttide-tech`）与根仓的 qtclass submodule 指针（**推送需授权**）。

**版本完成判据**：G3 全绿 + 阶段 4 真浏览器通过 + `lite/v0.7.3` CI 成功 + 5.5 线上回读/手机复验通过。

---

# `lite/v0.7.4`（候选）：我的作品（R3）

- [ ] 依赖身份云 `sub` ↔ 学习云 `learner_id`/slug 映射；登录后在「学习」Tab 增加「我的作品」，换号/退出自然切换 SWR key。
- [ ] 未映射时展示本机选择身份或公开作品集，不硬编码对照表。
- [ ] 发布门禁同 G3 + 真浏览器；版本号 `v0.7.4` 需用户确认，发版复制阶段 5。

## 已发布基线

- `lite/v0.7.2`（2026-12-24）：详见 [`CHANGELOG.md`](CHANGELOG.md)；历史任务不在本 TODO 重复分解。

## 本版本明确不做

- 不加第四个底部 Tab、不改三 Tab 语义；不接 Gitea/不搬 token/不把作品文件放进 `public/`。
- 不做作品写操作与「我的作品」（R3，归 `v0.7.4`）；不重构 ContentGate、报名、支付、FAQ；不新增路由/状态/UI 依赖（react-router 与 SWR 已够）。
