# qtclass-cli TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag 需用户发令。

## 正式版

- [ ] 尚无正式版；待首个预发布 `cli/v0.1.0-alpha.1` 发布并回读后再定正式版号。
- [ ] 正式版前完成本地门禁、构建、安装验证与发布记录；正式版 tag 与 GitHub Release 需用户发令。

## 预发布版

### `cli/v0.1.0-alpha.1`（首个预发布，已定号）

- [ ] 本地门禁：`cargo fmt --check`、`cargo test` 通过；构建可执行文件并本地安装验证 `qtclass content validate --base-url …` 对五个内容接口可用。
- [ ] 版本源与 tag 对齐：`Cargo.toml` 保持 `0.1.0-alpha.1`，发 tag `cli/v0.1.0-alpha.1`（需用户发令）；GitHub Release 勾 Pre-release；确认 cli 发布通道（仓内暂无 cli 工作流）。
- [ ] 前置：provider `v0.7.0` 已上线五个内容接口，否则校验必 404。
