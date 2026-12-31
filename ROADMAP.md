# qtclass 整体 ROADMAP

> 本文件只写正式版规划，由主 scope 统一管理跨 scope 协调与完成引用；发布安排见 [`TODO.md`](TODO.md)；现状见 [`STATUS.md`](STATUS.md)。
> 各 scope 正式版规划见 [`src/provider/ROADMAP.md`](src/provider/ROADMAP.md)、[`src/lite/ROADMAP.md`](src/lite/ROADMAP.md)、[`docs/ROADMAP.md`](docs/ROADMAP.md)、[`src/studio/ROADMAP.md`](src/studio/ROADMAP.md)、[`src/site/ROADMAP.md`](src/site/ROADMAP.md)、[`src/cli/ROADMAP.md`](src/cli/ROADMAP.md)。版本号由用户拍板；本文不改 `package.json`/CHANGELOG 版本字段、不打 tag。

## 定位与边界

qtclass 是课堂应用的集成端与稳定门面：provider 把课程云 `qtcloud-course`、学习云 `qtcloud-learn`、身份云 `qtcloud-auth`、支付云 `qtcloud-pay` 的能力集成为 qtclass 自己的稳定接口，lite / studio / cli 与跨服务调用方使用同一套接口、字段、错误码与鉴权口径。

- 课程内容与验收标准由课程云定义；班级、报名、学习进度、作业与作品由学习云维护。
- qtclass 只做集成、适配与只读呈现，不设自有存储，不持作品数据、不接 Gitea token、不缓存作品字节，不做作品写操作。
- 学习以班级为中心组织作业，以作业为中心组织作品。

## 正式版规划（scope 完成引用）

执行顺序由主 scope 管理。**本轮（v0.7.0 契约改口）发布顺序判断**：

1. 网关先备：平台仓登记 `/qtclass/levels` `/qtclass/examples` `/qtclass/lessons`、撤 `/qtclass/content`（跨仓生产变更需发令；新路由对旧 provider 只是 404，不影响旧客户端）。
2. provider `provider/v0.7.0-alpha.1`：新契约（`/classes`、`classId`、五个内容接口、去班级写回）先上线。
3. lite `lite/v0.7.4-alpha.1` 与 studio `studio/v0.3.2-alpha.3` **必须同窗紧跟**：旧 lite/studio 仍调 `/cohorts` 与 `/content`，新 provider 上线后立即 404，不能隔批；新客户端又依赖新 provider 接口，故两者谁先谁后都有一小段不兼容窗，只能压到同一发版窗口。
4. docs `docs/v0.1.3`：接口契约冻结后同步发布，可在此窗口内随时发（不阻塞运行时）。
5. cli `cli/v0.1.0-alpha.1`：内容校验打新接口，等 provider `v0.7.0` 上线后再发。
6. site 不发（无未发布改动）。R3「我的作品」与学习以班级为中心的重构排在之后。

| Scope | 当前正式版 | 下一正式版 | 下一正式版完成引用 |
|:--|:--|:--|:--|
| provider | `v0.6.1`（2026-12-28） | `v0.7.0`（破坏性）：契约收口 + 班级报名用例 + 作业作品归属透传（预发布 `v0.7.0-alpha.2` 已上线） | 进行中 |
| lite | `v0.7.3`（2026-12-28） | `v0.7.4`：适配 provider v0.7.0 契约（五接口取数、class 口径；预发布 `v0.7.4-alpha.2` 已上线） | 进行中 |
| docs | `docs/v0.1.3`（2026-12-31） | 已发布 `docs/v0.1.3`（五个内容接口与 class 口径同步） | 已完成 |
| studio | `v0.3.1`（2026-12-18） | `v0.3.2`（预发布 `v0.3.2-alpha.3` 已上线：alpha → beta.1 → 正式版） | 进行中 |
| site | `v0.2.1`（2026-12-22） | 无待发；范围与版本号待用户确定 | 待用户确定 |
| cli | 尚无正式版 | 首个预发布 `cli/v0.1.0-alpha.1` 已发布；正式版号待定 | 首个预发布已完成 |

### 下一批正式版范围

- provider `v0.7.0`：本轮破坏性契约（class 更名、`/content` 拆五个内容接口、移除 `PUT /admin/cohorts/{id}`）已落地待发；同一版内续做班级报名用例与作业作品归属透传（等学习云数据）。
- lite `v0.7.4`：契约适配版，页面行为不变；学习以班级为中心的重构（学习 Tab 只列“我的班”、班级页按教学顺序列作业、作业页只列该作业作品、取消全站作品 Gallery）留作后续正式版。
- docs `docs/v0.1.3`：Provider API 参考按五个内容接口与 class 口径同步；已完成 `docs/v0.1.2` 定版记录见 `docs/STATUS.md`。
- studio `v0.3.2`：预发布线续发 alpha.3（班级页只读 + class 口径），随后 beta.1 与正式版。
- cli `cli/v0.1.0-alpha.1`：首个预发布，内容校验已对齐五个内容接口。
- site：无待发；范围与版本号待用户确定。

### 后续正式版范围

- R3「我的作品」：需在作业与作品归属上线、身份云 `sub` 与学习云 `learner_id`/slug 映射就绪后启动；provider、lite、docs 版本号待用户确定。
- docs 后续正式版：版本号待用户确定，跟随已发布产品变化同步，未上线内容不预写。
- studio、site、cli 后续正式版：待用户确定范围与版本号。

## 正式版完成引用规则

- 主 scope 以本表记录各 scope 正式版完成情况；scope 内部 `ROADMAP.md` 只写自身正式版计划，不写其他 scope 排序。
- 各 scope 正式版 tag 与 CHANGELOG 定版完成，且线上回读通过后，才在主表记为“已完成”；GitHub Release 记录缺失按待补事项管理，不影响已由 tag、部署与回读确定的正式版判定。
- 跨仓网关生产变更、terraform apply、生产数据迁移、parent/root submodule 指针推送需用户单独发令。

## 目标调用链（集成形态）

```
qtclass lite / studio / cli / 其他服务（继承同一稳定接口）
        │  https://api.quanttide.com/qtclass/portfolios · /learners/.../portfolios/...[/content/...]
        ▼
API 网关 qtclass 路由（跨仓生产变更，需授权）→ qtclass-provider FC
        │  internal/learn 集成层（字段适配、缓存、错误映射、内容流式透传）
        ▼
qtcloud-learn provider（/portfolios、档案、content、CORS、重试）
        ▼
Gitea quanttide-class raw（token 仅学习云持有；qtclass 不持凭据）
```

- 本地/网关未就绪时可用学习云直连做验收；跨服务正式入口以 `/qtclass/*` 为准。
- 当前 provider 的 `/portfolios` 只有 `class_id/class_name`，没有作业归属；作业与作品归属由学习云先提供数据，provider 集成后再供 lite 使用，不在 lite 前端把全站作品按作业分组。
