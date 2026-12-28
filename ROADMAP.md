# qtclass 整体 ROADMAP

> qtclass 应用仓（`quanttide/qtclass`）的整体版本主线与跨端节奏；端位执行计划见
> [`src/lite/ROADMAP.md`](src/lite/ROADMAP.md)（作品线）与 [`src/provider/ROADMAP.md`](src/provider/ROADMAP.md)（课程/支付/身份主链），
> 近端看板见仓根 [`TODO.md`](TODO.md)。版本号由用户拍板；本文不改 `package.json`/CHANGELOG 版本字段、不打 tag。

## 定位与边界

qtclass 是课堂应用的**聚合端与消费者**：provider 聚合课程云 `qtcloud-course`、学习云 `qtcloud-learn`、身份云 `qtcloud-auth` 与支付；
lite / studio / site 是前端。**不自持学员作品内容、不设作品侧存储、不重写上游能力。**

学员作品（portfolio）的**事实源与重逻辑全部在学习云 qtcloud-learn**：Gitea 只读接入、`LearnArtifact` 托管字段、
`GET /portfolios` 公开列表、`/learners/{l}/portfolios/{w}` 档案、`.../content/{path...}` 内容端点、CORS `*`、
502 重试与 srcdoc/blob 渲染范式，均已在学习云 provider `v0.1.1-beta.1` 与 lite `v0.1.0-beta.1` 线上验收（alpha 终点 `.10/.15`）。

## 2026-12-28 方向调整：作品线改为 lite 直连，取消 provider 代理列车

原计划让 qtclass provider 新增 `/portfolios` 等 3 条**作品代理路由**（`v0.6.1`）。复盘后判定该层为**重复建设**：

- 它不持有数据、不写领域逻辑，只是第三个 HTTP 转发跳，增加冷启动、超时与故障面；
- 不解决 FC 默认域名 `Content-Disposition: attachment`（真正解法是网关 content 路由或自定义域名，在学习云/平台侧）；
- qtclass lite 已具备 `LEARN_API_BASE_URL` 直连基建（默认 `https://api.quanttide.com/qtcloud-learn`），学习云公开读 CORS 已全开，浏览器可直接读列表/档案并 fetch 内容（`hosted_url` 为 FC 直连绝对地址）。

**决定**：

- **qtclass lite `v0.7.3` 直连学习云**完成「学习 Tab 学员作品」；已发 `lite/v0.7.3-alpha.1`（services+重试）继续 alpha.2/3。
- **qtclass provider 作品代理停止**：`provider/v0.6.1-alpha.1` 仅含内部 `internal/learn` 客户端、无路由无行为，保留为备用参考，**不发 `v0.6.1` 正式、不挂作品路由**。provider 主线仍是 `/content` v4、报名、支付、钱包、身份。
- 跨仓网关只补**学习云自己的**路由（`GET /qtcloud-learn/portfolios`、content 多段透传），不再新增 `/qtclass/portfolios` 代理路由；未登记期间 lite 用 FC 直连与 `/artifacts` 回退，不阻塞。
- 仅当未来出现浏览器跨域收紧、统一缓存/限流或服务端聚合的**硬需求**时，才重启 qtclass provider 作品层（另立版本与论证）。

## 版本主线（时间轴）

| 阶段 | 版本 | 主题 | 状态 |
|:--|:--|:--|:--|
| 已发布 | provider `v0.6.0` / lite `v0.7.2` | `/content` v4 学年模型；微信式「课程/学习/我的」三 Tab；报名/钱包/FAQ | 线上正式（2026-12-23/24） |
| 已发预发布 | lite `v0.7.3-alpha.1` | 作品数据服务 + 重试（无页面行为） | run `52299691169` success |
| **当前主线** | lite `v0.7.3-alpha.2 → alpha.3 → beta.1 → rc.1 → v0.7.3` | 学习 Tab 学员作品分区 + Gallery/Detail 压入页，直连学习云 | 进行中（alpha.2 组件） |
| 停止 | provider `v0.6.1`（仅 `alpha.1` 留存） | 原作品代理层 | 取消，不发正式 |
| R3（可选） | lite `v0.7.4` / provider `v0.6.2` | 登录学员 ↔ 学习云身份对齐，「我的作品」 | 待账号映射 |
| 收口 | 下一 minor | 网关 content 路由/自定义域名、iframe 手机适配、破坏性变更 | 由用户拍版本位 |

> 版本纪律：lite `0.7.2 → 0.7.3` 是兼容增量（新增分区/页面/服务，不改三 Tab 语义），不因是功能而跳 minor；
> 删除/改名/收紧契约、改底部 Tab 结构等破坏性变更才进下一 minor（`lite 0.8.0` 等，由用户定）。

## 目标调用链（直连）

```
学员手机（lite.class.quanttide.com）
  底部「学习」Tab ──「学员作品」分区（对应学习云）
      └─ Gallery 压入页 ─ 作品卡 ─ Detail 压入页（隐藏 TabBar）
                    │  services/portfolios.ts + contentFetch.ts
                    ▼  LEARN_API_BASE_URL（CORS *、匿名只读）
        qtcloud-learn：/portfolios · /learners/{l}/portfolios/{w}
                       .../content/{path...} → Gitea quanttide-class raw
```

降级：网关缺 `/portfolios` 时，服务层 404 回退 `/artifacts`+`/learners` join；内容 `hosted_url` 为学习云 FC 直连，自带 CORS，srcdoc/blob 渲染。

## 跨端协作与边界

- **事实源唯一**：Gitea token、raw、迁移、巡检、内容流式/Range 全部归 qtcloud-learn；qtclass 不搬 token、不复制作品源码、不做巡检。
- **网关是跨仓动作**：正本 `categories/quanttide-platform/scripts/api-gateway/deploy.sh`；学习云 `GET /portfolios` 与 content 多段路由的生产登记需用户另发令。
- **账号对齐（R3）未就绪**：学习云学员尚无账号，`learner_id` 与身份云 `sub` 仅在报名链路部分对齐；「我的作品」在映射前不做，本期只做公开作品集与按班级/学员浏览。
- **只读边界**：qtclass 作品线不引入任何写操作（不评论/提交/点赞）；写能力归对应域。
- **存储隔离**：qtclass 无作品存储；代理取消后更不缓存作品字节。
