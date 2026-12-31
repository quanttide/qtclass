# qtclass-provider 状态报告

> 更新日期：2026-12-31
> 规划见 [`ROADMAP.md`](ROADMAP.md) 与 [`TODO.md`](TODO.md)。

## 当前版本

- 正式版：`v0.6.1`（2026-12-28），tag `provider/v0.6.1`，Deploy Provider run `52340838721` success。
- 当前预发布版：`v0.7.0-alpha.2`（2026-12-31），tag `provider/v0.7.0-alpha.2`，Deploy Provider run `52938904130` success；上一批 `v0.7.0-alpha.1`（2026-12-31，run `52937701433` success）。
- 上一正式序列：`v0.6.1-alpha.1..5` → `v0.6.1-beta.1` → 正式版 `v0.6.1`（跳过 rc，用户发令）。
- 发布记录：`provider/v0.7.0-alpha.1`、`v0.7.0-alpha.2` tag 已推远端、Deploy 成功、GitHub Release Pre-release 已建；公网网关五个内容接口 200、`/qtclass/content` 与 `/qtclass/cohorts` 404。

## 当前能力

- 作品只读稳定接口：`GET /portfolios`（`class_id`/`learner_slug`/`limit`）、`GET /learners/{learnerSlug}/portfolios/{workSlug}`、`GET /learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}`。
- 内容接口（`/levels` `/courses` `/classes` `/examples` `/lessons`）、报名、支付、钱包、身份接口保持运行；不持作品数据、不接 Gitea token、不缓存作品字节、不做作品写操作。
- 线上证据：qtclass FC `/portfolios` 返回 17 条，均带 slug、无 note；档案 200；公网网关 `/qtclass/portfolios` 与 `/qtclass/learners/lijiehan/portfolios/lianliankan-onet` 回读 200。

## 当前缺口

- `/portfolios` 只有 `class_id/class_name`，没有作业归属；学习云尚未提供班级作业清单与作品所属作业的数据。
- 作业与作品归属的稳定接口未实现；版本号待用户确定。
- 已知 FC 默认域名对顶层 HTML 响应 `Content-Disposition: attachment`，应用层已强制 `inline`。
