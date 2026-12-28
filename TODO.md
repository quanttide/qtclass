# qtclass TODO（按预发布版本组织的整体看板）

> 配套整体 [`ROADMAP.md`](ROADMAP.md)。本文件是跨端**发布列车 + 预发布晋级看板**；端位函数/文件级任务见
> [`src/provider/TODO.md`](src/provider/TODO.md) 与 [`src/lite/TODO.md`](src/lite/TODO.md)。
>
> **目标正式版已经用户确认**：provider `v0.6.1`、lite `v0.7.3`。它们是在已发布正式版（provider `v0.6.0` / lite `v0.7.2`）之后的**兼容增量**，
> 按规范必须先走预发布序列，**不能把未开发内容直接标记为发布 `v0.6.1`/`v0.7.3`**。
> 具体 `-alpha.N` 发版、打 tag、CI 部署、推送、网关/CDN 变更均需用户发令；未发令前只本地写码与测试。

## 版本列车总览

| 端位 | 已发布基线 | 目标正式版 | 预发布序列 | 当前状态 |
|:--|:--|:--|:--|:--|
| provider | `v0.6.0` | **`v0.6.1`** | `v0.6.1-alpha.N → beta.1 → rc.1 → v0.6.1` | 未开发，从 `alpha.1` 起 |
| lite | `v0.7.2` | **`v0.7.3`** | `v0.7.3-alpha.N → beta.1 → rc.1 → v0.7.3` | 未开发，从 `alpha.1` 起 |
| 候选列车 | `v0.6.1` / `v0.7.3` | `v0.6.2` / `v0.7.4` | 账号对齐（R3），另立预发布线 | 候选，依赖身份映射 |

> tag 轴独立：`provider/v0.6.1-alpha.1`、`lite/v0.7.3-alpha.1` 分属 `provider/`、`lite/` 前缀，**一条 tag 一推**（一次推多个会触发 Actions 零 run）；
> 预发布 tag 同样触发真实 CI/部署，半成品默认只本地提交。已发 alpha 不覆盖、不重打，新批次递增 `alpha.N+1`。

---

# 目标列车：provider `v0.6.1` + lite `v0.7.3`（学员作品进「学习」Tab）

**列车范围**：provider 只读聚合学习云作品读面（不接 Gitea、无存储）；lite 在现有「学习」Tab 内新增「学员作品」分区与 Gallery/Detail 压入页（不加底部 Tab）。
**上游已就绪**：学习云 `qtcloud-learn` provider `v0.1.1-alpha.10`、学习云 lite `v0.1.0-alpha.15`（作品端点、重试、`srcdoc/blob`、502 处置均已经线上验收）。

## 四段晋级看板

### ① Alpha — 分批开发 + 本地闸门（可连续发 `-alpha.N` 给真人看）

Alpha 以“**一个可独立验收批次 = 一个 `-alpha.N`**”推进；端位 TODO 只把**当前 alpha 批**写成函数/文件级细单，后续 alpha 只留候选标题。

| 预发布批次 | provider `v0.6.1` 线 | lite `v0.7.3` 线 | 批次验收（升下一 alpha 判据） |
|:--|:--|:--|:--|
| **`alpha.1`（当前批）** | `internal/learn` portfolio DTO + `ListPortfolios`/`GetPortfolio` + 单测 | `services/portfolios.ts` + `contentFetch.ts`（重试）+ 单测 | `go test ./internal/learn/...` 绿；`npx vitest run src/services` 绿；不依赖真实网络 |
| `alpha.2`（候选批） | `OpenContent` 流式客户端 + HTTP handler/路由/透传 + handler 测试 | `PortfolioFrame`/`PortfolioCard` 组件 + 组件测试 | provider `go test ./...` + `go vet` 绿；lite `vitest run src/components/Portfolio` 绿 |
| `alpha.3`（候选批，按需） | 联调/契约修正 | `Learning` 分区 + Gallery/Detail 页面/路由 + 页面测试 | lite `npm test` 全绿（旧约 120 不回归）；本地 dev 点通主链路 |

- **Alpha 出口判据（→ beta）**：计划承诺能力代码闭环（provider 三路由 + lite 从学习 Tab 到作品详情/渲染），本地 `gofmt -l`/`go vet`/`go test ./...` 与 lite `lint/test/build` 全绿。是否把每个 alpha 打成线上预发布 tag 由用户逐批发令；不发 tag 时 alpha 只是本地批次号。

### ② Beta — 功能闭环 + 真浏览器/预发验收（`beta.1`，问题多递增 `beta.N`）

- [ ] 用户发令后发布 `provider/v0.6.1-beta.1`、`lite/v0.7.3-beta.1`；CHANGELOG 顶节、版本源（lite `package.json`/lock）、tag 三件套同号。
- [ ] 390×844 真浏览器：学习 Tab → 作品分区 → Gallery 筛选 → HTML 作品可玩、图片作品可见、返回正常、深链刷新不白屏、无横向溢出。
- [ ] 弱网/瞬时 502 自动重试与错误回退；死链/空 `hosted_url` 显示原始出处而非白屏。
- [ ] provider FC 直连三端点回读 200，内容字节/类型与学习云一致；lite 现有登录/报名/课时/钱包/FAQ 主链无回归。
- **Beta 出口判据（→ rc）**：功能与验收项全部闭环；阻塞缺陷清零或降级为书面已知问题。

### ③ RC — 代码冻结 + 完整回归（`rc.1`，通常一个）

- [ ] 发布 `provider/v0.6.1-rc.1`、`lite/v0.7.3-rc.1`；此后只修阻塞缺陷，修完按需 `rc.2`。
- [ ] 全量回归：provider `go test ./... -count=1` + `go vet`；lite `npm run lint && npm test && npm run build`；若该仓要求则跑 `./tests/provider-lite-e2e.sh`。
- [ ] **网关配套（跨仓，需单独授权）**：`categories/quanttide-platform/scripts/api-gateway/deploy.sh` 登记并部署 3 条 `/qtclass/...` 作品路由；未授权则 lite 用 `QTCLOUD_LEARN_API_BASE_URL` 直连学习云降级，网关项不阻塞 RC。
- [ ] 预发/CDN 回读 + 真机复验；`docs/api-references/provider.md` 对齐。
- **RC 出口判据（→ 正式）**：无未处理阻塞缺陷，tag/CI/部署/CDN 回读一致，用户确认发正式。

### ④ 正式 — `provider/v0.6.1` + `lite/v0.7.3`（去掉预发布后缀）

- [ ] 用户发令：CHANGELOG 折叠预发布/`[Unreleased]` 为 `## [0.6.1] - <日期>`、`## [0.7.3] - <日期>`；lite `package.json` + `package-lock.json` 同步 `0.7.3`（lock 顶层当前停在 `0.6.1`，先 `npm install --package-lock-only` 校正）。
- [ ] 打并推 `provider/v0.6.1`、`lite/v0.7.3`（一条一推），监控 deploy workflow 成功。
- [ ] 线上回读 `https://api.quanttide.com/qtclass/portfolios`（网关就绪时）、`https://lite.class.quanttide.com/learning/works` 与一条详情深链 200，真机复验。
- [ ] 按 `repo-family-push` 更新 parent 仓（`defaults/quanttide-tech`）与根仓 qtclass submodule 指针（推送需授权）。

## 阻塞缺陷口径（任一存在即不晋级，修复后重新起算观察）

1. 作品内容稳定 502/504 且无重试、无错误回退或白屏；
2. 代理/前端泄露学习云 token、Gitea 凭据或 `proposal_ref` 等内部字段；
3. lite 现有登录/报名/课时进度/钱包/FAQ 任一主链回归，或测试数下降且无说明；
4. 展示未授权学员/作品（公开范围以学习云 `quanttide-class` limited 组织与课程方确认为准）；
5. 预发布三件套（版本源 / CHANGELOG / tag）不同号，或 tag 推送后 CI/部署未成功。

## 观察期（正式发布前后）

- [ ] 正式后至少一个观察周期：真机走通「学习 Tab → Gallery → HTML 作品玩一局 → 图片作品 → 返回」最简闭环。
- [ ] 关注作品内容冷启动 502、网关路由、CDN 深链/尾斜杠、移动端性能与 FC 耗时；问题回灌为 patch 或候选列车。
- [ ] FC 默认域名 `Content-Disposition: attachment` 的根治（自定义域名）在学习云/平台侧推进；qtclass 同源网关代理可规避浏览器直连 FC。
- [ ] 破坏性候选（改底部三 Tab、删旧兼容、收紧契约）不进本 patch 列车，统一留待下一 minor 并由用户拍版本位。

## 待定（需用户拍板）

- [ ] **是否开始 `alpha.1` 写码**（provider 客户端+测试 / lite services+测试）；本地提交不推送。
- [ ] **是否发预发布 tag**：每个 `-alpha.N` / `beta` / `rc` 的打 tag 与 CI 部署均需单独发令。
- [ ] **网关变更**：是否授权登记并部署 3 条 `/qtclass/...` 作品路由（跨仓生产）；或 lite 先用 `QTCLOUD_LEARN_API_BASE_URL` 直连学习云发布。
- [ ] **R3 时机**：账号/身份映射是否进入候选列车 `provider v0.6.2` / `lite v0.7.4`；此前不做「我的作品」。
