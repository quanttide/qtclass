# qtclass-studio ROADMAP

现状见 [`STATUS.md`](STATUS.md)；本文件只写 studio 正式版规划；发布安排见 [`TODO.md`](TODO.md)。版本号由用户拍板；本文不改 `pubspec.yaml` 版本、不打 tag。

## 正式版

### `v0.3.1`（已发布）

2026-12-18 发布：Flutter 生产与管理工作台；统一外壳与视觉语言，按课程 / 班级 / 实践三类业务对象组织页面；管理员登录、班级接入 provider、课程列表与详情、课时预览等。

### 下一正式版（版本号待用户确定）

- 范围以当前已上线内容为基线，纳入口径确认后的账目页与“实践”页下线改动；具体范围与版本号待用户确定。
- 保持管理员经 qtcloud-auth 登录，数据经 provider 只读获取；班级状态与字段由学习云写入面管理；不新增自有存储。
- 正式版 tag 与 GitHub Release 需用户发令；发布后回读 `studio.class.quanttide.com` 与 `version.json`。

### 后续正式版

- 待用户确定范围与版本号；不在 ROADMAP 预写未确认功能。
