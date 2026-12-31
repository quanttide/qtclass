# qtclass 整体 ROADMAP

> 本文件只写正式版规划，由主 scope 统一管理跨 scope 协调与完成引用；发布安排见 [`TODO.md`](TODO.md)；现状见 [`STATUS.md`](STATUS.md)。
> 各 scope 正式版规划见 [`src/provider/ROADMAP.md`](src/provider/ROADMAP.md)、[`src/lite/ROADMAP.md`](src/lite/ROADMAP.md)、[`docs/ROADMAP.md`](docs/ROADMAP.md)、[`src/studio/ROADMAP.md`](src/studio/ROADMAP.md)、[`src/site/ROADMAP.md`](src/site/ROADMAP.md)、[`src/cli/ROADMAP.md`](src/cli/ROADMAP.md)。版本号由用户拍板；本文不改 `package.json`/CHANGELOG 版本字段、不打 tag。

## 定位与边界

qtclass 是课堂应用的集成端与稳定门面：provider 把课程云 `qtcloud-course`、学习云 `qtcloud-learn`、身份云 `qtcloud-auth`、支付云 `qtcloud-pay` 的能力集成为 qtclass 自己的稳定接口，lite / studio / cli 与跨服务调用方使用同一套接口、字段、错误码与鉴权口径。

- 课程内容与验收标准由课程云定义；班级、报名、学习进度、作业与作品由学习云维护。
- qtclass 只做集成、适配与只读呈现，不设自有存储，不持作品数据、不接 Gitea token、不缓存作品字节，不做作品写操作。
- 学习以班级为中心组织作业，以作业为中心组织作品。

## 正式版规划（scope 完成引用）

执行顺序由主 scope 管理：provider → lite → docs；R3「我的作品」排在其后。studio、site、cli 的下一正式版范围与版本号待用户确定，不纳入当前执行顺序。

| Scope | 当前正式版 | 下一正式版 | 下一正式版完成引用 |
|:--|:--|:--|:--|
| provider | `v0.6.1`（2026-12-28） | 版本号待用户确定：集成学习云的班级作业与作业作品归属，提供稳定只读接口 | 未完成 |
| lite | `v0.7.3`（2026-12-28） | 版本号待用户确定：学习以班级为中心组织作业，以作业为中心组织作品 | 未完成 |
| docs | `docs/v0.1.1`（2026-12-31） | 版本号待用户确定：跟随已发布产品变化同步 | 已完成 |
| studio | `v0.3.1`（2026-12-18） | 以当前已上线改动为基线，范围与版本号待用户确定 | 待用户确定 |
| site | `v0.2.1`（2026-12-22） | 范围与版本号待用户确定 | 待用户确定 |
| cli | 尚无正式版 | 范围与版本号待用户确定 | 待用户确定 |

### 下一批正式版范围

- provider：先等学习云提供班级作业清单与作品所属作业的数据，再在 `internal/learn` 接入并对调用方提供稳定只读接口与字段；现有 `/portfolios`、`/learners/...`、`/content` v4、报名、支付、钱包与身份接口不破坏。
- lite：学习 Tab 只列“我的班”；班级页 `/learning/classes/:classId` 按教学顺序列作业；作业页 `/learning/classes/:classId/assignments/:assignmentId` 只列该作业下的作品；作品详情保留 `/learning/works/:learnerSlug/:workSlug` 并显示所属班级与作业；取消全站作品 Gallery `/learning/works`，旧地址重定向回学习 Tab。
- docs：已完成 `docs/v0.1.1` 定版（以已上线产品内容为准冻结，去除 Lite 页面参考中的未上线标记，同步用户指南、Provider API 参考与开发者指南）。
- studio、site、cli：下一正式版范围与版本号待用户确定；当前各 scope 只维护正式版基线，不自行新增范围。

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
