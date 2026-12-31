# qtclass-cli ROADMAP

现状见 [`STATUS.md`](STATUS.md)；本文件只写 cli 正式版规划；发布安排见 [`TODO.md`](TODO.md)。版本号由用户拍板；本文不改 `Cargo.toml` 版本、不打 tag。

## 正式版

### 当前正式版

尚无正式版。

### `cli/v0.1.0-alpha.1`（首个预发布，已定号）

- 内容：`content validate` 已对齐 provider 五个内容接口（`/levels` `/courses` `/classes` `/examples` `/lessons`），校验五类集合、学年字典、课程 `level` 与课时内嵌课程云内容及引用关系。
- 发布：本地门禁（`cargo fmt --check`、`cargo test`、构建与安装验证）；tag `cli/v0.1.0-alpha.1`；GitHub Release 勾 Pre-release；需用户发令。仓内无 cli 发布工作流，发布通道待确认。

### 正式版（版本号待用户确定）

- 待首个预发布回读后按正式版流程定版；正式版发布前需完成本地门禁、构建与安装验证；正式版 tag 与 GitHub Release 需用户发令。

### 后续正式版

- 待用户确定范围与版本号；不预写未确认功能。
