# qtclass-lite ROADMAP

qtclass 学员端（`src/lite/`，React 19 + Vite + TypeScript + react-router-dom 7 + SWR）。当前版本 `v0.7.2`：
微信式外壳「课程 / 学习 / 我的」三 Tab，`ContentGate` 内容闸门、报名/课时进度/钱包/FAQ 已上线，约 120 测试。
下一版建议 `v0.7.3`：在「**学习**」Tab（该 Tab 对应学习云）内部新增「**学员作品**」分区与作品档案压入页，
调用链 `Learning 分区 → PortfolioGallery/Detail → services/portfolios.ts 默认 qtclass 同源 /portfolios（provider v0.6.1 稳定契约）→ qtclass-provider → 学习云内容端点`。
**2026-12-28 最终方向（用户拍板）：必须经 qtclass provider 集成，保持 qtclass 接口稳定、供跨服务继承**；`QTCLOUD_LEARN_API_BASE_URL` 直连仅作本地/网关未就绪的临时降级。
页面/服务结构见 [README.md](README.md)。

## v0.7.3：学习 Tab 内的学员作品（只读）

把学习云已在 `lite.learn.cloud.quanttide.com` 验证的作品集体验，按 qtclass 的外壳与路由惯例接进「学习」Tab。
**不新增底部 Tab、不改三 Tab 结构、不接 Gitea**；作品数据**默认经 qtclass provider 稳定接口**（`QTCLASS_API_BASE_URL` → `/portfolios` 与两级档案；provider `v0.6.1` 集成学习云 beta.1），
仅本地开发/网关未就绪时用 `QTCLOUD_LEARN_API_BASE_URL` **临时直连学习云降级**（CORS 与重试已具备；`/portfolios` 404 回退 `/artifacts`+`/learners` join）。渲染层移植学习云 lite 的**纯前端模式**：
`contentFetch` 瞬时 502 重试、HTML `fetch → srcdoc`（注入 `<base href>`、解析开场页跳转）、图片/视频 `fetch → blob URL`。

### 做

| 项 | 对应位置 | 验收 |
|:---|:---------|:-----|
| 作品 API 服务 | 新增 `src/services/portfolios.ts`（类型 `Portfolio`、`listPortfolios/getPortfolio`、双基址） | 默认基址 `bases.qtclass`（`QTCLASS_API_BASE_URL`，provider v0.6.1 稳定契约）；`QTCLOUD_LEARN_API_BASE_URL` 存在时切直连降级；qtclass `/portfolios` 未就绪时回退 `/artifacts`+join；单测覆盖基址选择与回退 |
| 内容重试/渲染工具 | 新增 `src/services/contentFetch.ts`（移植学习云：429/502/503/504 与网络错最多 3 次退避，404 不重试）与 `src/components/PortfolioFrame.tsx`（`srcdoc`/blob/死链回退） | 单测模拟首次 502 第二次 200；HTML/图片/视频/空 `hosted_url` 四态渲染正确；无 token 出现在前端 |
| 学习 Tab 作品分区 | 改 `src/pages/Learning.tsx`：在「我的班」之后（或无报名时也可见）加「学员作品」区，展示按班级分组的作品卡 + 「查看全部」 | 未登录/无报名学员仍能浏览公开作品；现有 `ClassPlan`、进度、报名逻辑零回归 |
| 作品集压入页 | 新增 `src/pages/PortfolioGallery.tsx`（班级/学员筛选、作品网格）与 `src/pages/PortfolioDetail.tsx`（标题/班级/状态 + `PortfolioFrame` + 原始出处） | 390px 单列、无横向溢出；详情为压入页，`TabBar` 隐藏，顶栏返回 `/learning/works` |
| 路由与导航 | 改 `src/routes.ts`：新增 `portfolioGallery:'/learning/works'`、`portfolioDetail:'/learning/works/:learnerSlug/:workSlug'`；`App.tsx` 加两条 `<Route>`；确认 `isTabPath` 对新路径返回 false | 浏览器后退/深链刷新可用；现有 `/courses/:slug`、`/lessons/:name`、`/mine/*` 不回归 |
| 测试 | 新增 `PortfolioGallery.test.tsx`、`PortfolioDetail.test.tsx`、`contentFetch.test.ts`；扩充 `Learning.test.tsx` | `npm test` 全绿（现有约 120 + 新增），`npm run lint`、`npm run build` 通过 |
| 真浏览器验收 | 本地 `npm run dev`/preview + 线上发布后 390×844 实测 | 从「学习」Tab 点作品 → 游戏/图片可见可交互 → 返回；弱网/瞬时 502 自动重试；死链显示原始出处而非白屏 |

### 不做

- 不新增底部第四个 Tab（用户已拍板：作品放在「学习」内部）；不改 `TabBar` 的三 Tab 与图标体系；
- 不在 qtclass lite 接 Gitea token、不做 `srcdoc` 之外的源码抓取/镜像、不把作品文件放进 `public/`；
- 不做作品评论/点赞/提交/反馈写操作；不做「我的作品」（依赖 R3 账号映射，`v0.7.4` 候选）；
- 不重构 `ContentGate`、`EnrollmentProvider`、SWR 配置、登录/支付/FAQ 等既有链路；
- 不改课程内容契约 `/content` v4 与 `models/content.ts`。

### 约束

- **基址与环境变量**：qtclass lite 的变量不带 `VITE_` 前缀，由 `vite.config.ts` 的 `injectEnv` 映射（见 README）；
  作品默认走 qtclass 同源 `QTCLASS_API_BASE_URL` 的稳定接口；`QTCLOUD_LEARN_API_BASE_URL` 仅作直连降级，不新造 `VITE_*`。
- **路由/尾斜杠**：qtclass 走 CDN/OSS SPA fallback 与 react-router（不同于学习云私有 OSS 的尾斜杠坑）；内部 `Link to=` 用路由常量，
  深链刷新依赖现有 SPA fallback；发布后实测 `/learning/works` 与一条详情深链直接刷新为 200。
- **样式**：只用 `src/index.css`/`App.css` 既有 CSS 变量与组件风格，作品卡复用学习云 lite 的信息结构但 class 命名纳入 qtclass 体系；
  移动端优先，桌面端网格自适应。
- **只读与公开范围**：作品仅展示学习云 `quanttide-class` limited 组织下已对齐的公开投影；不展示 `proposal_ref` 等内部字段，
  不输出任何凭据；未授权/死链作品给占位与原始出处。
- **版本节奏**：正式版线的兼容新增建议 `v0.7.3`（patch）；版本号/tag/发版由用户拍板，本文件不改 `package.json`/CHANGELOG 版本节。
  qtclass lite 发版走 `.github/workflows/deploy-lite.yml`（`lite/*` tag → OSS `qtclass-lite` + CDN `lite.class.quanttide.com`）。

## v0.7.4（候选）：我的作品（R3，待账号对齐）

- 登录学员按身份云 `sub` ↔ 学习云 `learner_id`/slug 映射，在「学习」Tab 增加「我的作品」；
- 映射未就绪前继续展示公开作品集与本机选择身份（不硬编码对照表）。

## 验证

```bash
cd src/lite
npm run lint
npm test
npm run build
npm run preview -- --host 0.0.0.0
```

线上验收（`lite/v0.7.3` 发布后）：

- 打开 `https://lite.class.quanttide.com/learning` → 不登录也能看到「学员作品」分区；
- 进入 `/learning/works` → 班级分组与作品卡齐全；点 `lianliankan-onet` → iframe `srcdoc` 内游戏可玩；
- 390px 视口无横向滚动，详情页无底部 TabBar，返回回到作品集；
- 断网/模拟 502 时出现重试或可重试错误卡，不白屏；
- 回归：课程 Tab、课时详情、报名、我的/钱包/FAQ 主链各点一条。
