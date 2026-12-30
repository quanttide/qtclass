# qtclass-studio TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag 需用户发令。

## 正式版

### 下一正式版（版本号待用户确定）

- [ ] 确认下一正式版范围与版本号；范围以当前已上线改动为基线（账目页、实践页下线），不自行新增功能。
- [ ] 范围确认后：完成本地门禁、构建与线上回读；检查管理员登录、课程/班级/账目主链与“实践”页下线无回归。
- [ ] 正式版 tag 与 GitHub Release 需用户发令；发布后回读 `studio.class.quanttide.com/version.json`。

### 后续正式版

- [ ] 待用户确定范围与版本号。

## 预发布版

### 当前预发布版 `v0.3.2-alpha.2`（2026-12-22，已上线）

- [x] alpha.1：新增账目页、发券能力与测试。
- [x] alpha.2：下线“实践”页（随 provider `GET /tasks` 下线），侧栏五项减为四项，首页对象概览减为课程 / 班级两张卡。
- [x] tag `studio/v0.3.2-alpha.2`；Deploy Studio success；线上 `version.json` 版本 `0.3.2-alpha.2`。
- [ ] 是否继续 beta/正式版及版本号待用户确定；未发令前保持当前预发布基线。

### 历史序列

`v0.3.1-alpha.1..5` → 正式版 `v0.3.1`（2026-12-18）；随后 `v0.3.2-alpha.1` → `v0.3.2-alpha.2`（当前预发布版）。
