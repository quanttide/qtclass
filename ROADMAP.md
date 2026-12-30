# qtclass 整体 ROADMAP

> qtclass 应用仓（`quanttide/qtclass`）的整体版本主线与跨端节奏；端位执行计划见
> [`src/provider/ROADMAP.md`](src/provider/ROADMAP.md)、[`src/lite/ROADMAP.md`](src/lite/ROADMAP.md) 与 [`docs/ROADMAP.md`](docs/ROADMAP.md)，预发布执行单见各 scope `TODO.md` 与仓根 [`TODO.md`](TODO.md)。
> 版本号由用户拍板；本文不改 `package.json`/CHANGELOG 版本字段、不打 tag。

## 定位：qtclass 是面向课堂的「稳定集成层」

qtclass 是课堂应用的**集成端与稳定门面（facade / 防腐层）**：provider 把课程云 `qtcloud-course`、学习云 `qtcloud-learn`、
身份云 `qtcloud-auth`、支付 `qtcloud-pay` 的能力**集成、收敛成 qtclass 自己的稳定接口**；lite / studio / cli 以及未来其他服务
都**继承同一套 qtclass 契约**（路径、DTO、错误码、鉴权口径），不直接耦合各上游的易变实现、字段与域名。

- 学员作品（portfolio）的**事实源与重逻辑在学习云 qtcloud-learn**：Gitea 只读接入、内容按请求读 raw、`/portfolios` 与两级档案、
  content 端点、CORS、502 重试、srcdoc/blob 渲染范式均在学习云 `provider v0.1.1-beta.1` / `lite v0.1.0-beta.1` 验收（alpha 终点 `.10/.15`）。
- **但 qtclass 必须经自己的 provider 集成并对外提供稳定 `/portfolios` 契约**：学习云从 alpha 演进到 beta（新增 `learner_slug/name`、
  独立公开投影、CORS，未来还有 Range/ETag），这些变化被 qtclass provider 的 DTO/适配层吸收；只要 qtclass 对外契约稳定，
  qtclass lite、studio、cli 与跨服务调用方就不受学习云/Gitea 变动影响（跨服务继承）。
- qtclass provider **不持作品数据、不接 Gitea token、不缓存作品字节**，只做集成读取、必要的元数据缓存/陈旧降级、内容流式透传与错误映射。

## 2026-12-28 决策：保留并完成 provider 集成层（否决“lite 直连、取消代理”）

复盘时曾提议跳过 qtclass provider、由 lite 直连学习云以减少一跳；**用户明确否决（“必须要集成，方便跨服务继承，保持 qtclass 接口稳定”）**。最终方向：

- **qtclass provider `v0.6.1` 作品集成列车继续并完成**：在已发 `v0.6.1-alpha.1`（`internal/learn` 客户端 + 单测）基础上，
  alpha.2 对齐学习云 beta.1 新契约并补齐**内容流式代理 + 3 条稳定路由**，alpha.3 联调修正，beta/rc 后发 `v0.6.1` 正式。
- **qtclass lite `v0.7.3` 默认走 qtclass 同源集成接口**（`services/portfolios.ts` 的 `bases.qtclass`）；
  `QTCLOUD_LEARN_API_BASE_URL` 直连**仅作本地开发/网关未就绪的临时降级**，不是目标架构，也不作为跨服务契约。
- 跨仓网关新增 **qtclass 自己的** `/qtclass/portfolios` 等路由（指向 qtclass FC），让外部服务经 `api.quanttide.com/qtclass` 继承稳定接口；
  学习云路由可另补供运维/降级，但**跨服务正式入口是 `/qtclass/*`**。

## 稳定契约边界（qtclass 对外承诺）

以下一经 `v0.6.1` 发布即纳入 qtclass 稳定接口，上游学习云变更在 provider 内部消化：

| qtclass 稳定接口 | 上游学习云来源（可替换/演进） | 说明 |
|:--|:--|:--|
| `GET /portfolios`（支持 `class_id`/`learner_slug`/`limit`） | 学习云 `GET /portfolios`（beta.1；旧 `/artifacts` 回退） | qtclass 公开作品集 DTO，字段/分页/错误码稳定 |
| `GET /learners/{l}/portfolios/{w}` | 学习云两级档案（beta.1 带 `learner_slug/name`） | 单件档案稳定投影 |
| `GET /learners/{l}/portfolios/{w}/content/{path...}` | 学习云 content 端点 → Gitea raw | 流式透传 `Content-Type`/缓存/范围，inline，不缓冲大文件 |
| 统一错误体 `{error:{code,message}}` 与 qtclass 错误码 | 学习云 `APIError` 经 `mapAPIError` 转换 | 不泄漏学习云/Gitea 内部地址与 token |

- 鉴权：作品读面**公开只读**（与学习云公开投影一致）；管理/巡检类能力不进入 qtclass 公开契约。
- 兼容：`v0.6.1` 全部为新增可选字段/端点，旧 `/content` v4、报名、支付、钱包、身份与既有接口保持不破坏；破坏性收口留下一 minor。

## 版本主线（时间轴）

| 阶段 | 版本 | 主题 | 状态 |
|:--|:--|:--|:--|
| 已发布基线 | provider `v0.6.0` / lite `v0.7.2` | `/content` v4 学年模型；三 Tab；报名/钱包/FAQ | 线上正式（2026-12-23/24） |
| 已发布（收口） | provider `v0.6.1` / lite `v0.7.3` | 学员作品稳定集成层 + 学习 Tab 学员作品（alpha.1..5 / alpha.1..3 → beta.1 → 正式，跳过 RC） | 线上正式（2026-12-28） |
| 已发预发布 | docs `v0.1.0-beta.1` → `beta.2` | 文档站边界与内容整理：`beta.1` intro 重写与对齐现行产品；`beta.2` 四区边界写入 `CONTRIBUTING.md`、intro 收束、用户/开发/API 参考归位 | 2026-12-30（见 `docs/ROADMAP.md`、`docs/TODO.md`） |
| 下一候选（版本号待用户定） | lite 学习功能重整 | 学习以班级为中心组织作业，以作业为中心组织作品；学习 Tab 只列我的班，新增班级页、作业页，作品列表归作业，取消全站作品 Gallery；依赖学习云/provider 补作业与作品归属契约 | 规划中，见 `src/lite/ROADMAP.md` |
| 文档正式候选 | docs `v0.1.0` | 以 `beta.2` 为基线，待 lite 学习重整实装并同步后冻结校验 | 需用户发令；预发布推进见 `docs/TODO.md` |
| R3 候选 | provider `v0.6.2` / lite 版本待用户定 | 账号对齐、「我的作品」（同样经 qtclass 稳定接口）；排在作业模型之后，文档同步候补 docs `v0.2.0` | 待身份映射与作业模型 |

> 版本纪律：provider `0.6.0→0.6.1`、lite `0.7.2→0.7.3` 是兼容增量（新增只读端点/页面/可选字段），不因是功能跳 minor；
> 删除/改名/收紧契约、改底部 Tab 结构等破坏性变更才进下一 minor（由用户定版本位）。

## 文档站 scope（docs）

文档站 scope 与 provider / lite 并列，正式线规划见 [`docs/ROADMAP.md`](docs/ROADMAP.md)，预发布执行单见 [`docs/TODO.md`](docs/TODO.md)。当前预发布基线 `docs/v0.1.0-beta.2`（2026-12-30，Deploy Docs run `52722872738` success）：四区边界写入 `CONTRIBUTING.md`，intro 三篇收束为稳定定位与概念，用户指南承接当前版本操作，开发者指南与 API 参考归位。

- **正式线**：`docs/v0.1.0` 首次正式版，按 `docs/ROADMAP.md` 在 Lite 学习功能重整实装并同步后完成冻结校验，再由用户发令发 tag；`docs/v0.2.0` 候选跟随 Lite 学习重整、R3「我的作品」与 Studio 等产品版本同步，intro 不随界面细节变化。
- **预发布线**：下一批 `docs/v0.1.0-rc.1`（冻结回归，需用户发令）→ 正式版；`docs/v0.2.0-alpha.1` 候选待产品版本触发后启动。规划文件不进 MyST 站点目录；文档四区边界按 `CONTRIBUTING.md` 的「文档」节执行。

## 目标调用链（集成形态）

```
qtclass lite / studio / cli / 其他服务（继承同一稳定契约）
        │  https://api.quanttide.com/qtclass/portfolios · /learners/.../portfolios/...[/content/...]
        ▼
API 网关 qtclass 路由（跨仓生产变更，需授权）→ qtclass-provider FC
        │  internal/learn 集成层（DTO/缓存/错误映射/内容流式透传；稳定契约）
        ▼
qtcloud-learn provider v0.1.1-beta.1（/portfolios、档案、content、CORS、重试）
        ▼
Gitea quanttide-class raw（token 仅学习云持有；qtclass 不持凭据）
```

本地/网关未就绪：qtclass provider 可直连学习云 FC/网关验收（`LearnBase`）；lite 可用 `QTCLOUD_LEARN_API_BASE_URL` 临时直连降级，但发布与跨服务集成以 `/qtclass` 同源为准。

## 跨端协作与边界

- **事实源唯一、契约在 qtclass 稳定**：Gitea 接入、巡检、内容 Range/ETag、快照迁移归学习云；qtclass 做集成、适配、稳定化与课堂体验，不重复实现上游重逻辑。
- **网关是跨仓发布收尾（agent 自行推进，不再上抛授权选择）**：正本 `categories/quanttide-platform/scripts/api-gateway/deploy.sh`；内部服务回源已改为 learn FC 直连（alpha.4 `QTCLASS_LEARN_API_BASE_URL`），公网网关只负责 qtclass 对外 3 条稳定路由，由 agent 在发布窗口登记并 DeployApi 回读；未登记前功能经 qtclass FC 域名验收，不阻塞。
- **学习组织模型**：学习以班级为中心组织作业，以作业为中心组织作品；班级、作业、作品由学习云维护，qtclass 只集成与只读呈现。当前 provider `/portfolios` 尚无作业归属，学习云/provider 先补作业清单与作品归属契约后 Lite 再上线重整页面，不在前端把全站作品自行按作业分组。
- **账号对齐（R3）未就绪**：学习云学员尚无账号，`learner_id` 与身份云 `sub` 仅在报名链路部分对齐；「我的作品」在映射与作业模型之前不做，当前为公开只读作品。
- **只读边界**：作品线无写操作（不评论/点赞/提交）；不缓存作品字节、不新增作品 OSS/NAS。
