# qtclass 状态报告

> 更新日期：2026-12-30
> 仓库：quanttide/qtclass
> 主 scope 现状见本文件；各 scope 现状见各自 `STATUS.md`；版本规划见 [`ROADMAP.md`](ROADMAP.md) 与 [`TODO.md`](TODO.md)。

## 主 scope 现状

- 定位：课堂应用的集成端与稳定门面；provider 聚合课程云、学习云、身份云、支付云能力，lite / studio / cli 与其他调用方使用 qtclass 接口。
- 当前正式版：provider `v0.6.1`（2026-12-28）、lite `v0.7.3`（2026-12-28）、studio `v0.3.1`（2026-12-18）、site `v0.2.1`（2026-12-22）；docs、cli 尚无正式版。
- 当前预发布版：docs `docs/v0.1.0-beta.2`（2026-12-30）、studio `v0.3.2-alpha.2`（2026-12-22，线上版本）；provider、lite、site 无未收口预发布版；cli 的 `0.1.0-alpha.1` 仅在 `Cargo.toml` 中，无 tag 与 GitHub Release，不计作已发布预发布版。
- 跨仓网关：`/qtclass/portfolios`、`/qtclass/learners/{learnerSlug}/portfolios/{workSlug}` 已登记并公网回读 200；作品内容由档案地址直取。
- 学习功能方向：学习以班级为中心组织作业，以作业为中心组织作品；provider 与 lite 的下一版本按此规划，尚未实现；文档源已按规划改写并标“规划中”，未发布。

## Scope 现状

| Scope | 正式版 | 预发布版 | 现状文件 |
|:--|:--|:--|:--|
| provider | `v0.6.1`（2026-12-28） | 无未收口预发布版 | [`src/provider/STATUS.md`](src/provider/STATUS.md) |
| lite | `v0.7.3`（2026-12-28） | 无未收口预发布版 | [`src/lite/STATUS.md`](src/lite/STATUS.md) |
| docs | 无正式版 | `docs/v0.1.0-beta.2`（2026-12-30，当前基线） | [`docs/STATUS.md`](docs/STATUS.md) |
| studio | `v0.3.1`（2026-12-18） | `v0.3.2-alpha.2`（2026-12-22，当前预发布基线，线上） | [`src/studio/STATUS.md`](src/studio/STATUS.md) |
| site | `v0.2.1`（2026-12-22） | 无未收口预发布版 | [`src/site/STATUS.md`](src/site/STATUS.md) |
| cli | 无正式版 | 无已发布预发布版（`Cargo.toml` `0.1.0-alpha.1` 未发布） | [`src/cli/STATUS.md`](src/cli/STATUS.md) |

## 当前未收口

- provider 与 lite 下一版本等待学习云提供班级作业与作业作品归属数据，版本号待用户确定。
- docs 源内存在未发布的 Lite 学习页面规划改动，当前线上仍为 `docs/v0.1.0-beta.2`。
- studio 当前处于预发布版 `v0.3.2-alpha.2`，下一正式版范围与版本号待用户确定。
- 发布记录缺口：provider `v0.6.1` 与 lite `v0.7.3` 的 tag、CHANGELOG、部署与线上回读已完成，但 GitHub Release 记录缺失；对应批次的 alpha/beta tag 也未建 GitHub Release。docs 历史 `alpha.1`/`alpha.2` 的 GitHub Release 已补勾 Pre-release。
- 跨仓网关 `deploy.sh` 曾因无关路由 `qtcloud-execute-lists` 漂移退出 1，作品路由已在失败前生效并回读 200。
- FC 默认域名对顶层 HTML 响应 `Content-Disposition: attachment`，provider 应用层已 `inline`，lite 以 fetch + srcDoc 规避，平台/学习云侧待根治。

## 规划入口

- 主 scope 协调与版本完成引用：[`ROADMAP.md`](ROADMAP.md)、[`TODO.md`](TODO.md)、[`STATUS.md`](STATUS.md)
- 各 scope 规划与现状：`src/provider/`、`src/lite/`、`docs/`、`src/studio/`、`src/site/`、`src/cli/` 下的 `ROADMAP.md`、`TODO.md`、`STATUS.md`
