# qtclass TODO（学员作品接入 · 新方向：lite 直连学习云）

> 配套整体 [`ROADMAP.md`](ROADMAP.md)；端位执行单见 [`src/lite/TODO.md`](src/lite/TODO.md)。
>
> **2026-12-28 方向调整（基于新情况）**：学员作品的事实源、Gitea 接入、内容端点、CORS、重试与渲染范式**全部在 qtcloud-learn 且已线上验收**。
> qtclass 不再建设 provider 作品代理层（原 `v0.6.1` 代理列车**停止**），改为 **qtclass lite 直连 qtcloud-learn 读面**。
> 已发布的 `provider/v0.6.1-alpha.1`（纯客户端，无路由、无行为）保留为历史/备用参考，**不挂 HTTP 路由、不发 `v0.6.1` 正式版**。
>
> **发布授权（2026-12-28）**：qtclass lite 的预发布版本按计划完成、本地门禁绿后**默认发布并线上验证，不再请示**；
> 但 `rc/正式 tag`、跨仓网关生产变更、terraform apply、parent/root submodule 指针推送仍需用户单独发令。

## 版本列车总览（新）

| 端位 | 已发布基线 | 新计划 | 序列 | 当前状态 |
|:--|:--|:--|:--|:--|
| **qtclass lite** | 正式 `v0.7.2`；预发布 `lite/v0.7.3-alpha.1`（数据服务，无页面行为） | **`v0.7.3`：学习 Tab 内学员作品（直连学习云）** | `alpha.1✅ → alpha.2（组件）→ alpha.3（分区+页面）→ beta.1 → rc.1 → v0.7.3` | alpha.1 已发，下一步 alpha.2 |
| qtclass provider | 正式 `v0.6.0`；`v0.6.1-alpha.1`（仅内部客户端） | **作品代理取消**；`v0.6.1` 不发正式；provider 继续其课程/支付/身份主链 | 无作品列车；未来账号映射另立 `v0.6.2` | 作品代理停止 |
| 跨仓网关 | 已登记 learn 档案 `/learners/{l}/portfolios/{w}` 与 `/artifacts` | 补 learn **`GET /portfolios`** 与 **content `{path...}`** 路由（指向 learn FC） | 生产变更，**需授权** | 待授权；未授权时 lite 走 FC 直连/旧 `/artifacts` 回退 |
| 候选：R3 账号对齐 | — | 登录学员 ↔ 学习云 learner 身份，「我的作品」 | lite `v0.7.4` / provider `v0.6.2` | 依赖身份映射 |

> tag 轴独立、**一条 tag 一推**（一次推多个会触发 Actions 零 run）；预发布 tag 触发真实 CI/部署，已发 tag 不覆盖不重打。

---

# 目标列车：lite `v0.7.3` —— 学习 Tab 内学员作品（直连学习云）

**列车范围**：在现有「课程 / 学习 / 我的」三 Tab 外壳下，于「学习」Tab 的「我的班」之后新增「学员作品」分区，
并提供 Gallery 与 Detail 两个压入页（隐藏底部 TabBar）。**不加底部 Tab、不改三 Tab 语义、不接 Gitea、不持有作品数据/凭据。**

**调用链（新，无 qtclass provider 跳）**：

```
学员手机 lite.class.quanttide.com
  学习 Tab ── 学员作品分区 ── 查看全部 ── PortfolioGallery（压入页）
        │                              └─ 作品卡 ─ PortfolioDetail（压入页）
        │                                            │
        │                  services/portfolios.ts（直连基址 LEARN_API_BASE_URL）
        │                                            ▼
        │              qtcloud-learn 读面（已开 CORS *、已线上验收）
        │                GET /portfolios · /learners/{l}/portfolios/{w}
        │                .../content/{path...}（srcdoc/blob + 重试）
        ▼
  （作品内容/列表均不经过 qtclass-provider）
```

**基址与降级**：`services/content.ts` 的 `LEARN_API_BASE_URL`＝构建注入 `QTCLOUD_LEARN_API_BASE_URL`，
否则由 `QTCLASS_API_BASE_URL` 的 origin 推导 `/qtcloud-learn`（默认 `https://api.quanttide.com/qtcloud-learn`）。
该基址下 `/portfolios` 与 content 路由未在网关登记前：
- 列表：`portfolios.ts` 已实现 `/portfolios → 404 回退 /artifacts + /learners join`（注意：qtclass lite 的 `services/portfolios.ts` 与 learn lite 版字段一致，需复用同一回退语义）；
- 内容：`hosted_url` 是学习云 **FC 直连绝对地址**（`https://qtcloudarn-prod-...fcapp.run/...`），浏览器可直接 fetch（CORS `*`），不依赖网关 content 路由；
- 故**网关补路由不阻塞 qtclass lite 开发与 alpha 发布**，只影响“统一同源域名/缓存”的干净形态。

## 四段晋级看板

### ① Alpha — 分批开发 + 本地门禁（完成即发 alpha）

| 批次 | 交付 | 出口判据 |
|:--|:--|:--|
| `alpha.1` ✅ 已发 | `services/portfolios.ts`（双基址/映射/join）+ `contentFetch.ts`（重试）+ 12 测试 | 21 files / 132 tests、lint/build 绿；run `52299691169` success |
| **`alpha.2`（当前批）** | `PortfolioFrame.tsx`（srcdoc/blob、开场跳转、重试/错误态）+ `PortfolioCard.tsx` + 组件测试 | 组件测试四态（html/image/死链/失败）、blob 回收、卡片 href；`vitest run src/components/Portfolio` 绿 |
| `alpha.3` | 学习 Tab「学员作品」分区 + `PortfolioGallery`/`PortfolioDetail` 页面与路由 + 页面测试 | `npm test` 全绿（132 只增）、lint/build 绿；本地 dev 点通「学习→分区→Gallery→Detail」 |

- Alpha 出口：从学习 Tab 到作品详情/渲染的完整链路代码闭环，本地全门禁绿；按授权逐批发 `-alpha.N` 并线上回读。

### ② Beta — 功能闭环 + 390×844 真浏览器

- [ ] 发 `lite/v0.7.3-beta.1`（版本源/CHANGELOG/tag 同号）。
- [ ] 真机：学习 Tab → 作品分区 → 查看全部 → 班级筛选 → 连连看可玩 → 图片作品可见 → 返回；深链刷新不白屏；弱网/502 重试与错误卡；无横向溢出。
- [ ] 回归：现有登录/报名/课时进度/钱包/FAQ/ContentGate 主链不回归。
- **Beta 出口**：闭环、阻塞缺陷清零或书面降级（已知：iframe 高度/嵌套滚动的手机适配）。

### ③ RC — 冻结 + 全量回归（需发令）

- [ ] 发 `rc.1`，只修阻塞缺陷；全量 lint/test/build + 真机复验 + 线上 CDN 回读。
- [ ] 网关学习云路由（`/portfolios`、content）若已授权登记，回读 `https://api.quanttide.com/qtcloud-learn/portfolios` 200；未登记则按 FC 直连/回退验收，不阻塞 RC。
- **RC 出口**：无未处理阻塞、CI/部署/回读一致，用户确认发正式。

### ④ 正式 `lite/v0.7.3`（需发令）

- [ ] 同步 `package.json` + `package-lock.json` 为 `0.7.3`；CHANGELOG 折叠；一条一推 tag `lite/v0.7.3`；盯 deploy-lite（OSS `qtclass-lite` + CDN `lite.class.quanttide.com`）。
- [ ] 线上回读 `/learning/works` 与一条详情深链；按 `repo-family-push` 更新 parent/root submodule 指针（推送需授权）。

## 阻塞缺陷口径

1. 作品持续 502/504 且无重试/错误回退或白屏；
2. 前端出现任何学习云 token、Gitea 凭据（qtclass 直连只用匿名公开端点）；
3. lite 现有登录/报名/进度/钱包/FAQ 主链回归，或测试数下降且无说明；
4. 展示未授权学员/作品（范围以学习云 `quanttide-class` limited 组织与课程方确认为准）；
5. 预发布三件套不同号，或 tag 推送后 CI/部署失败。

## 观察期

- 正式后真机走通「学习 Tab → Gallery → HTML 作品玩一局 → 图片 → 返回」；关注冷启动 502、CDN 深链/尾斜杠、iframe 高度与 FC 耗时。
- FC 默认域名 `Content-Disposition: attachment` 的根治（学习云自定义域名/网关 content 代理）在学习云/平台侧推进；qtclass 用 srcdoc/blob 已绕行。

## 待定（需用户拍板）

1. **网关学习云路由补登记**：是否授权在 `categories/quanttide-platform/scripts/api-gateway/deploy.sh` 增加 `GET /qtcloud-learn/portfolios` 与 content `{path...}`（多段透传若网关不支持，content 继续走 FC 直连）。
2. **qtclass provider 作品客户端处置**：保留 `v0.6.1-alpha.1` 不发正式（推荐），还是未来把它改造为“服务端聚合/缓存代理”（仅当出现浏览器跨域/缓存/限流硬需求时重启）。
3. **R3 账号对齐**时机：是否进入 `lite/v0.7.4`；此前只做公开作品集与按班级/学员浏览。
