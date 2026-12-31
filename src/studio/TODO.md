# qtclass-studio TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag 需用户发令。

## 正式版

### `v0.3.2`（下一正式版，已定号，预发布线进行中）

- [x] 范围已定：账目页、实践页下线为基线，纳入班级页只读与 class 口径（`/classes`、`classId`、`Class*` 模型与文件改名）。
- [ ] alpha.3 之后：完成本地门禁（`flutter analyze`、`flutter test`）、构建与线上回读；检查管理员登录、课程/班级/账目主链与“实践”页下线无回归。
- [ ] 正式版 `studio/v0.3.2` tag 与 GitHub Release 需用户发令；发布后回读 `studio.class.quanttide.com/version.json`。

### 后续正式版

- [ ] 待用户确定范围与版本号。

## 预发布版

### 下一预发布版 `studio/v0.3.2-alpha.3`（当前批）

- [x] 班级页改只读（随 provider 移除 `PUT /admin/cohorts/{id}`）：删 `ClassApi.writeBack`、三态迁移与「下一步」「编辑字段」按钮，首页待处理只按报名人数列出。
- [x] class 口径：`class_state.dart` / `class_api.dart` / `class_screen.dart` / `class_detail_screen.dart`，读 `GET /classes`。
- [x] 切 `pubspec.yaml` 版本到 `0.3.2-alpha.3`；闸门（`flutter analyze`、`flutter test`）通过；发 tag `studio/v0.3.2-alpha.3`；Deploy Studio run `52938173377` success；回读 `version.json` 为 `0.3.2-alpha.3`。
- [ ] 旧版 `v0.3.2-alpha.2`（线上）调 `/cohorts`，新 provider 上线后 404；须与 provider `v0.7.0` 同窗，不可隔批。

### 上一预发布版 `v0.3.2-alpha.2`（2026-12-22，已上线）

- [x] alpha.1：新增账目页、发券能力与测试。
- [x] alpha.2：下线“实践”页（随 provider `GET /tasks` 下线），侧栏五项减为四项，首页对象概览减为课程 / 班级两张卡。
- [x] tag `studio/v0.3.2-alpha.2`；Deploy Studio success；线上 `version.json` 版本 `0.3.2-alpha.2`。

### 历史序列

`v0.3.1-alpha.1..5` → 正式版 `v0.3.1`（2026-12-18）；随后 `v0.3.2-alpha.1` → `v0.3.2-alpha.2`（当前预发布版）。
