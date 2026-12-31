# qtclass-lite 状态报告

> 更新日期：2026-12-30
> 规划见 [`ROADMAP.md`](ROADMAP.md) 与 [`TODO.md`](TODO.md)。

## 当前版本

- 正式版：`v0.7.3`（2026-12-28），tag `lite/v0.7.3`，Deploy Lite run `52341023247` success；线上版本 `0.7.3`，bundle `assets/index-tut3wgw9.js` 200。
- 当前预发布版：`v0.7.4-alpha.2`（2026-12-31），tag `lite/v0.7.4-alpha.2`，Deploy Lite run `52938483460` success；线上 `lite.class.quanttide.com` 已切五个内容接口。上一批 `v0.7.4-alpha.1`（2026-12-31，Deploy Lite `52938172719` failure：报名载荷 classId 撞名，已由 alpha.2 修复）。
- 上一正式序列：`v0.7.3-alpha.1..3` → `v0.7.3-beta.1` → 正式版 `v0.7.3`（跳过 rc，用户发令）。
- 发布记录：`lite/v0.7.3` 与上一批 alpha/beta tag 均已推远端、Deploy 成功，GitHub Release 已据 CHANGELOG 补齐（正式版非 Pre-release，alpha/beta 为 Pre-release）。

## 当前实现

- 三 Tab：课程 / 学习 / 我的。
- 学习 Tab `/learning`：我的班卡片 + 学员作品分区；我的班含进度、待续课时与“标记学完”；学员作品直接展示公开作品，含“查看全部”。
- 全站作品 Gallery `/learning/works`：按班级/类型筛选；作品详情 `/learning/works/:learnerSlug/:workSlug` 支持 HTML srcDoc、图片、视频渲染与重试。
- 作品数据默认经 qtclass provider 的 `/portfolios`、两级档案；`QTCLOUD_LEARN_API_BASE_URL` 直连仅作本地/网关未就绪降级。
- 课程内容（`/levels` `/courses` `/classes` `/examples` `/lessons`）、报名、支付、钱包、FAQ、我的主链已上线；作品只读，无写操作。

## 与目标方向的差距

- 当前学习功能按“我的班 + 学员作品平铺 / 全站 Gallery”实现，没有按“学习以班级为中心组织作业，以作业为中心组织作品”组织。
- 作品没有作业归属；没有班级页、作业页；旧全站作品 Gallery 仍在线。
- 下一版本尚未启动，版本号待用户确定；作业与作品归属数据依赖学习云与 qtclass provider 接口。
