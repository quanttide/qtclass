# qtclass TODO（学员作品集成列车 · provider 稳定契约 + lite 接入）

> 配套 [`ROADMAP.md`](ROADMAP.md)；端位执行单见 [`src/provider/TODO.md`](src/provider/TODO.md)、[`src/lite/TODO.md`](src/lite/TODO.md) 与 [`docs/TODO.md`](docs/TODO.md)。
>
> **2026-12-28 最终方向（用户拍板，否决“lite 直连、取消代理”）**：**必须做 qtclass provider 集成层**，把学习云能力收敛成 qtclass 自己的稳定接口，
> 供 lite / studio / cli 与跨服务调用方**继承同一契约**，隔离学习云/Gitea 的易变字段与域名。
> 已发 `provider/v0.6.1-alpha.1`（内部客户端）与 `lite/v0.7.3-alpha.1`（前端 services）继续向前，不废列车。
>
> **发布授权（2026-12-28）**：alpha/beta 预发布批次按计划完成、本地门禁绿后**默认发布并线上验证，不再请示**；
> 但 `rc/正式 tag`、跨仓网关生产变更、terraform apply、生产数据迁移、parent/root submodule 指针推送仍需用户单独发令。

## 版本列车总览

| 端位 | 已发布基线 | 目标正式版 | 预发布序列 | 当前状态 |
|:--|:--|:--|:--|:--|
| **provider** | **正式 `v0.6.1`（2026-12-28）**；历史 `v0.6.0` / alpha.1..5 / beta.1 | **`v0.6.1` 已发布** | `alpha.1..5✅→beta.1✅→v0.6.1✅`（跳过 RC，用户发令） | tag `provider/v0.6.1`，run `52340838721` success；FC `/portfolios` 17 条无 note、档案 200；公网网关 `/qtclass/portfolios` 与档案 200 |
| **lite** | **正式 `v0.7.3`（2026-12-28）**；历史 `v0.7.2` / alpha.1..3 / beta.1 | **`v0.7.3` 已发布** | `alpha.1..3✅→beta.1✅→v0.7.3✅`（跳过 RC，用户发令） | tag `lite/v0.7.3`，run `52341023247` success；线上 `0.7.3`、bundle `index-tut3wgw9.js` 200；`/learning/works` 与连连看深链 200 |
| **docs** | 预发布 `docs/v0.1.0-beta.2`（2026-12-30，此前 alpha.1..4 / beta.1） | `docs/v0.1.0` 首次正式版 | `alpha.1..4✅→beta.1✅→beta.2✅→rc.1（需发令）→v0.1.0（需发令）` | tag `docs/v0.1.0-beta.2`（2026-12-30）；Deploy Docs run `52722872738` success；GitHub Release Pre-release；关键页 12 个 `.html` 回读 200；预发布推进见 `docs/TODO.md`，正式线见 `docs/ROADMAP.md` |
| 跨仓网关 | qtclass 现有 `/content /me /enroll* /wallet* /orders /pay` 等 | 新增 **qtclass 对外稳定路由**指向 qtclass FC | 已登记 `/qtclass/portfolios` 与 `/qtclass/learners/{learnerSlug}/portfolios/{workSlug}`（commit `4fd9250`），公网回读均 200 | 本轮已落地；`deploy.sh` 在全量幂等比对中因无关路由 `qtcloud-execute-lists` 漂移更新失败而 exit 1（新路由已在失败前登记并生效）；内容由档案里的绝对地址直取，无需 content 网关路由 |
| 下一候选（lite） | 正式 `lite/v0.7.3` | 学习功能重整：学习以班级为中心组织作业、以作业为中心组织作品；学习 Tab 只列我的班，新增班级页/作业页，作品归作业，取消全站 Gallery | 版本号待用户定 | 规划中，见 `src/lite/ROADMAP.md`；依赖学习云/provider 作业与作品归属契约 |
| R3 候选 | — | 账号对齐「我的作品」（同样走 qtclass 契约）；排在班级→作业→作品重整之后 | provider `v0.6.2` / lite 版本待用户定 | 待身份映射与作业模型 |

> tag 轴独立、**一条 tag 一推**；预发布 tag 触发真实 CI/部署；已发 tag 不覆盖不重打。
>
> 文档站 scope 与 provider / lite 并列：预发布执行单 [`docs/TODO.md`](docs/TODO.md)，正式线 [`docs/ROADMAP.md`](docs/ROADMAP.md)。当前预发布基线 `docs/v0.1.0-beta.2`（2026-12-30，run `52722872738`）；下一预发布 `docs/v0.1.0-rc.1`（冻结回归，需用户发令）；首次正式 `docs/v0.1.0` 需用户发令。文档站只讲已成立内容，四区边界按 [`CONTRIBUTING.md`](CONTRIBUTING.md) 的「文档」节执行，规划文件不进 MyST 站点目录；Lite 学习重整与 R3「我的作品」落地后的文档同步挂 `docs/v0.2.0` 候选。

## 文档站 scope（docs）

- **正式线**：`docs/v0.1.0` 首次正式版（按 `docs/ROADMAP.md` 冻结校验后由用户发令）→ `docs/v0.2.0` 候选跟随 R3「我的作品」、Studio 等产品版本同步。
- **预发布线**：当前基线 `docs/v0.1.0-beta.2`（2026-12-30）→ 下一批 `docs/v0.1.0-rc.1`（冻结回归，需用户发令）→ 正式版；`docs/v0.2.0-alpha.1` 候选待产品版本触发后启动。

---

# 目标列车：provider `v0.6.1` 集成 + lite `v0.7.3` 接入（学员作品进「学习」Tab）

**列车范围**：
1. provider 在 `internal/learn` 集成学习云 beta.1 契约（含 `learner_slug/name`、公开 `/portfolios`），新增内容**流式透传**与 3 条 qtclass 稳定路由，统一错误码，补 handler 测试；不持数据/不接 Gitea token/不缓存字节。
2. lite 在「学习」Tab 内新增「学员作品」分区 + Gallery/Detail 压入页，默认调 qtclass 同源 `/portfolios`，渲染/重试复用已发 services；不加底部 Tab、不改三 Tab 语义。

**目标调用链（集成）**：

```
qtclass lite/studio/cli/其他服务
  → https://api.quanttide.com/qtclass/{portfolios,learners/{l}/portfolios/{w}[/content/{path...}]}
  → qtclass-provider（internal/learn 防腐/适配/流式；稳定契约 + 错误码）
  → qtcloud-learn provider v0.1.1-beta.1（/portfolios、档案、content、CORS、重试）
  → Gitea quanttide-class raw（凭据只在学习云）
```

**降级（仅临时，不改目标架构）**：网关 qtclass 路由未登记时，provider 可直连学习云基址做 alpha/beta 验收；lite 可用 `QTCLOUD_LEARN_API_BASE_URL` 临时直连学习云（services 已实现直连分支）。网关与正式跨服务入口以 `/qtclass/*` 为准。

## 四段晋级看板

### ① Alpha — 分批开发 + 本地门禁（完成即发）

| 批次 | provider `v0.6.1` | lite `v0.7.3` | 批次出口 |
|:--|:--|:--|:--|
| `alpha.1` ✅ | `internal/learn` Portfolio DTO/List/Get/ContentPath + 测试 | `services/portfolios.ts` + `contentFetch.ts` + 12 测试 | 双端 CI 成功（run `52299592074` / `52299691169`） |
| **`alpha.2`（当前）** | ① `Portfolio` DTO 补 `LearnerSlug/LearnerName`，`ListPortfolios` 优先 `/portfolios`、404 回退 `/artifacts`；② 新增流式 `OpenContent`（独立长超时 client，不整读）；③ 新增 handler：`GET /portfolios`、`GET /learners/{l}/portfolios/{w}`、`GET .../content/{path...}`（inline、透传 Content-Type/缓存/CORS、错误映射、不泄漏上游）；④ `main.go` 注册 3 路由；⑤ handler/流式/回退测试 | `PortfolioFrame.tsx`（srcdoc/blob、开场跳转、重试/错误/死链态）+ `PortfolioCard.tsx` + 组件测试（默认同源 qtclass） | provider `gofmt/vet/go test ./...` 绿；lite 组件测试 + `lint/build` 绿；各自打 alpha.2 发布 |
| `alpha.3` | 仅当同源联调暴露契约/流式/超时问题：修 `QTCLASS_LEARN_CONTENT_TIMEOUT`、FC timeout 对齐、大文件流式、错误码；不扩范围 | `Learning.tsx` 分区 + `PortfolioGallery/Detail` 页面与路由 + 页面测试；`App.tsx` 挂 Route；深链/尾斜杠 | lite `npm test`（132 只增）+ lint/build；本地/FC 点通「学习→分区→Gallery→Detail→试玩」 |

- **Alpha 出口（→ beta）**：provider 3 条稳定路由经 qtclass FC 直连 curl 全 200（列表含学员身份、内容字节/类型正确、404 错误码）；lite 从学习 Tab 到详情渲染闭环；双端全门禁绿。

### ② Beta — 同源联调 + 390×844 真浏览器

- [ ] 发 `provider/v0.6.1-beta.1`、`lite/v0.7.3-beta.1`（版本源/CHANGELOG/tag 同号）。
- [ ] qtclass FC（或网关授权后同源）验收：`/qtclass/portfolios`、两级档案、content 200，内容与学习云上游一致；错误体为 qtclass 码。
- [ ] 真机：学习 Tab → 作品分区 → 查看全部 → 班级筛选 → 连连看可玩 → 图片可见 → 返回；深链刷新不白屏；弱网/502 重试与错误卡；无横向溢出。
- [ ] 回归：登录/报名/课时进度/钱包/FAQ/ContentGate 与 provider 既有 `/content /me /enroll* /wallet* /pay` 主链不回归。
- **Beta 出口**：闭环、阻塞缺陷清零或书面降级（已知 iframe 高度/嵌套滚动的手机适配）。

### ③ RC — 冻结 + 全量回归（需发令）

- [ ] 发 `rc.1`，只修阻塞缺陷；provider `go vet/test ./...`、lite `lint/test/build` + 真机 + 线上回读。
- [ ] **网关配套（跨仓生产，单独授权）**：`categories/quanttide-platform/scripts/api-gateway/deploy.sh` qtclass 段登记 3 条路由（`/qtclass/portfolios`、`/qtclass/learners/{l}/portfolios/{w}`、`.../content/{path...}`，多级通配按网关能力）并 DeployApi RELEASE；回读 `https://api.quanttide.com/qtclass/portfolios` 200。
- [ ] `docs/api-references/provider.md` 补 qtclass 作品稳定契约（DTO/错误码/缓存）；写清与学习云契约的字段映射。
- **RC 出口**：无未处理阻塞、CI/部署/网关/回读一致，用户确认发正式。

### ④ 正式 `provider/v0.6.1` + `lite/v0.7.3`（需发令）

- [ ] CHANGELOG 折叠、provider 以 tag/CHANGELOG 为准、lite `package.json`+lock 切 `0.7.3`；一条一推正式 tag，盯 deploy 成功。
- [ ] 线上回读 qtclass 网关三接口 + `https://lite.class.quanttide.com/learning/works` 与详情深链，真机复验。
- [ ] 按 `repo-family-push` 更新 parent（`defaults/quanttide-tech`）与根仓 submodule 指针（推送需授权）。

## qtclass 稳定契约（跨服务继承，v0.6.1 冻结面）

| qtclass 接口 | 上游学习云来源 | 契约要点 |
|:--|:--|:--|
| `GET /portfolios` | learn `/portfolios`（beta.1；`/artifacts` 回退） | qtclass `Portfolio` DTO：`id/learner_id/learner_slug/learner_name/class_id/class_name/title/state/slug/hosted_url/content_kind/entry_path/link_status`；`class_id/learner_slug/limit`；默认上限 |
| `GET /learners/{l}/portfolios/{w}` | learn 两级档案 | 单件投影；未知 → qtclass 404 码（如 `portfolio_not_found`/`learner_not_found`） |
| `GET .../content/{path...}` | learn content → Gitea raw | 流式 `io.Copy`；透传 `Content-Type/Cache-Control/ETag`；强制 `Content-Disposition: inline`；不缓冲；错误不泄漏 token/上游内网地址 |
| 错误 | learn `APIError` 经 `mapAPIError` | 统一 `{error:{code,message}}`；404/502/504 稳定码；CORS 由 qtclass `httpx.CORS` 统一 |

## 阻塞缺陷口径

1. 作品持续 502/504 且无重试/错误回退或白屏；content 代理缓冲整文件导致超时/OOM。
2. qtclass 响应/日志泄漏学习云或 Gitea token、内网地址、`proposal_ref`/`check_detail` 等内部字段。
3. provider 既有课程/报名/支付/身份路由或 lite 登录/进度/钱包/FAQ 主链回归，或测试数下降无说明。
4. 展示未授权学员/作品（以学习云 `quanttide-class` limited 组织与课程方确认为准）。
5. 预发布三件套不同号，或 tag 后 CI/部署失败。

## 观察期

- 正式后真机走通「学习 Tab → Gallery → HTML 玩一局 → 图片 → 返回」；关注冷启动 502、网关、CDN 深链/尾斜杠、iframe 高度、FC 耗时与 content 流式内存。
- FC 默认域名 `attachment` 根治（学习云自定义域名或网关 content 代理）在平台/学习云侧推进；qtclass 同源 content 代理 + inline 是课堂侧的规避与稳定化手段。

## 待定（agent 每轮自行判断推进，不把方案选择上抛；仅记录客观外部依赖）

1. **网关 qtclass 3 条对外稳定路由**：由 agent 在 `categories/quanttide-platform/scripts/api-gateway/deploy.sh` 自行登记并在发布窗口执行、回读；多级 `{path...}` 若网关不支持，content 公网入口走 qtclass FC 域名并记录，不阻塞 lite 组件/页面推进。
2. **R3 账号对齐**：时机由 agent 按身份映射就绪度安排进 provider `v0.6.2` / lite `v0.7.4`；此前只做公开作品集与按班级/学员浏览。
3. **FC 默认域名 attachment 与 iframe 高度**：agent 在 lite alpha.2/3 用 srcdoc/blob 与 `dvh`/容器高度解决体验；平台层自定义域名/网关 content 代理排入 learn beta.3/平台批次自行落地。
