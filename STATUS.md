# qtclass 状态报告

> 更新日期：2027-01-02
> 仓库：quanttide/qtclass
> 主 scope 现状见本文件；各 scope 现状见各自 `STATUS.md`；版本规划见 [`ROADMAP.md`](ROADMAP.md) 与 [`TODO.md`](TODO.md)。

## 主 scope 现状

- 定位：课堂应用的集成端与稳定门面；provider 聚合课程云、学习云、身份云、支付云能力，lite / studio / cli 与其他调用方使用 qtclass 接口。
- 当前正式版：provider `v0.6.1`（2026-12-28）、lite `v0.7.3`（2026-12-28）、docs `docs/v0.1.3`（2026-12-31）、studio `v0.3.1`（2026-12-18）、site `v0.2.1`（2026-12-22）；cli 尚无正式版。
- 当前预发布版：provider `v0.7.0-alpha.3`（2027-01-02，staging 线上）、lite `v0.7.4-alpha.3`（2027-01-02，staging 线上）、studio `v0.3.2-alpha.4`（2027-01-02，staging 线上）、site `v0.2.2-alpha.1`（2027-01-02，staging 线上）、docs `v0.2.0-alpha.3`（2027-01-02，staging 线上）、cli `cli/v0.1.0-alpha.1`（2026-12-31，GitHub Release Pre-release）。
- 预发布环境已建立（quanttidetech.com：`api.quanttidetech.com/qtclass` 网关、`class` / `lite.class` / `studio.class` / `docs.class` 四个站、provider staging FC `qtclass-staging`、独立 state `qtclass/staging.tfstate` 与独立桶 `qtclass-staging-*`）；部署触发已改为 GitHub Release published（rc 预发布（tag 含 `-rc.`）→ Environment staging，alpha/beta 预发布不部署云上，正式 release → prod）；首次预发布版本 provider `v0.7.0-alpha.3`、lite `v0.7.4-alpha.3`、studio `v0.3.2-alpha.4`、site `v0.2.2-alpha.1`、docs `v0.2.0-alpha.3`，四域与网关回读 200、匿名 `/me` 401。
- 跨仓网关：`/qtclass/portfolios`、`/qtclass/learners/{learnerSlug}/portfolios/{workSlug}` 已登记并公网回读 200；作品内容由档案地址直取。
- 学习功能方向：学习以班级为中心组织作业，以作业为中心组织作品；provider 与 lite 的下一版本按此规划，尚未实现；文档站已定版 `docs/v0.1.3`，规划中页面保留标记。
- 预发布演练（2027-01-02）：注册登录可走（lite 注册并登录成功、API 同路径 200）；报名与交作业不通（staging 课程云 0 课 0 课时、qtclass 与学习云班级均 0 条，lite 无作业入口、学习云 assignments 无班 404 `class_not_found`），缺口与下一迭代计划见 [`TODO.md`](TODO.md)。

## Scope 现状

| Scope | 正式版 | 预发布版 | 现状文件 |
|:--|:--|:--|:--|
| provider | `v0.6.1`（2026-12-28） | 无未收口预发布版 | [`src/provider/STATUS.md`](src/provider/STATUS.md) |
| lite | `v0.7.3`（2026-12-28） | 无未收口预发布版 | [`src/lite/STATUS.md`](src/lite/STATUS.md) |
| docs | `docs/v0.1.3`（2026-12-31） | 无未收口预发布版 | [`docs/STATUS.md`](docs/STATUS.md) |
| studio | `v0.3.1`（2026-12-18） | `v0.3.2-alpha.2`（2026-12-22，当前预发布基线，线上） | [`src/studio/STATUS.md`](src/studio/STATUS.md) |
| site | `v0.2.1`（2026-12-22） | 无未收口预发布版 | [`src/site/STATUS.md`](src/site/STATUS.md) |
| cli | 无正式版 | 无已发布预发布版（`Cargo.toml` `0.1.0-alpha.1` 未发布） | [`src/cli/STATUS.md`](src/cli/STATUS.md) |

## 当前未收口

- staging 前端登录走 staging 身份云、课程数据只读正式课程云（课程云无 staging），预发布域名证书为 Let's Encrypt（ZeroSSL 当日 504 换签），四域续期钩子已挂。
- provider 与 lite 下一版本等待学习云提供班级作业与作业作品归属数据，版本号待用户确定。
- docs 已定版 `docs/v0.1.3`（2026-12-31），Provider API 参考按五个内容接口与 class 口径重写，规划中页面保留“规划中”标记。
- studio 当前处于预发布版 `v0.3.2-alpha.2`，下一正式版范围与版本号待用户确定。
- 发布记录：provider `v0.6.1` 与 lite `v0.7.3` 及其 alpha/beta 批次的 GitHub Release 已按 CHANGELOG 补齐（正式版非 Pre-release，alpha/beta 为 Pre-release）；docs 历史 `alpha.1`/`alpha.2` 的 Pre-release 标记已补正。
- 跨仓网关 `deploy.sh` 曾因无关路由 `qtcloud-execute-lists` 漂移退出 1，作品路由已在失败前生效并回读 200。
- FC 默认域名对顶层 HTML 响应 `Content-Disposition: attachment`，provider 应用层已 `inline`，lite 以 fetch + srcDoc 规避，平台/学习云侧待根治。

## 规划入口

- 主 scope 协调与版本完成引用：[`ROADMAP.md`](ROADMAP.md)、[`TODO.md`](TODO.md)、[`STATUS.md`](STATUS.md)
- 各 scope 规划与现状：`src/provider/`、`src/lite/`、`docs/`、`src/studio/`、`src/site/`、`src/cli/` 下的 `ROADMAP.md`、`TODO.md`、`STATUS.md`
