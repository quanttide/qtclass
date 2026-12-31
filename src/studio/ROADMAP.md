# qtclass-studio ROADMAP

现状见 [`STATUS.md`](STATUS.md)；本文件只写 studio 正式版规划；发布安排见 [`TODO.md`](TODO.md)。版本号由用户拍板；本文不改 `pubspec.yaml` 版本、不打 tag。

## 正式版

### `v0.3.1`（已发布）

2026-12-18 发布：Flutter 生产与管理工作台；统一外壳与视觉语言，按课程 / 班级 / 实践三类业务对象组织页面；管理员登录、班级接入 provider、课程列表与详情、课时预览等。

### `v0.3.2`（下一正式版，已定号，预发布线进行中）

- 范围以已上线改动为基线：账目页、实践页下线，加本轮班级页改为只读（随 provider 移除班级写回接口）与 class 口径（`/classes`、`classId`、`Class*` 模型与文件改名）。
- 保持管理员经 qtcloud-auth 登录，数据经 provider 只读获取；班级状态与字段由学习云写入面管理；不新增自有存储。
- 预发布序列：当前 `studio/v0.3.2-alpha.2`（已上线）→ 下一 `studio/v0.3.2-alpha.3` → `studio/v0.3.2-beta.1` → 正式版 `studio/v0.3.2`（rc 与正式版 tag 需用户发令）；发布后回读 `studio.class.quanttide.com` 与 `version.json`。

### 后续正式版

- 待用户确定范围与版本号；不在 ROADMAP 预写未确认功能。
