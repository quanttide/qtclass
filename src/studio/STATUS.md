# qtclass-studio 状态报告

> 更新日期：2026-12-30

## 版本现状

- 正式版：`v0.3.1`（2026-12-18），tag `studio/v0.3.1`，GitHub Release 正式版；Deploy Studio success。
- 当前预发布版：`v0.3.2-alpha.3`（2026-12-31），tag `studio/v0.3.2-alpha.3`，GitHub Release Pre-release；Deploy Studio run `52938173377` success；线上 `version.json` 为 `0.3.2-alpha.3`。当前处于预发布阶段，尚无对应正式版。
- 历史序列：`v0.3.1-alpha.1..5` → 正式版 `v0.3.1`；随后 `v0.3.2-alpha.1` → `v0.3.2-alpha.2` → `v0.3.2-alpha.3`。

## 当前实现

- Flutter 生产与管理工作台；首页 / 课程 / 班级 / 账目四栏；课程与班级管理、内容预览；「实践」栏目已随 provider `GET /tasks` 下线移除。
- 部署：`studio.class.quanttide.com`；管理员经 qtcloud-auth 登录，数据经 provider 读取/写回。

## 未收口

- `v0.3.2-alpha.2` 仍未进入 beta 或正式版；是否继续及版本号待用户确定。
- 下一正式版范围与版本号待用户确定，规划见 [`ROADMAP.md`](ROADMAP.md) 与 [`TODO.md`](TODO.md)。
