# qtclass-cli TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag 需用户发令。

## 正式版

- [ ] 尚无正式版；待首个预发布 `cli/v0.1.0-alpha.1` 发布并回读后再定正式版号。
- [ ] 正式版前完成本地门禁、构建、安装验证与发布记录；正式版 tag 与 GitHub Release 需用户发令。

## 预发布版

### `cli/v0.1.0-alpha.1`（首个预发布，已定号）

- [x] 本地门禁：`cargo fmt --check`、`cargo test` 通过；`cargo build --release` 通过，`qtclass content validate --base-url https://api.quanttide.com/qtclass` 线上校验通过。
- [x] 版本源与 tag 对齐：`Cargo.toml` 与 tag `cli/v0.1.0-alpha.1` 一致；GitHub Release Pre-release 已建（仓内暂无 cli 发布工作流，未推 crates.io）。
- [x] 前置：provider `v0.7.0-alpha.2` 已上线五个内容接口。
