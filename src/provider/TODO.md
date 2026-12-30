# qtclass-provider TODO

> 配套 [`ROADMAP.md`](ROADMAP.md)（仅正式版）；现状见 [`STATUS.md`](STATUS.md)。
> 发布授权：alpha/beta 预发布完成本地门禁、构建与线上回读后按授权默认发布；rc/正式版 tag、跨仓网关生产变更需用户发令。

## 正式版

### 下一正式版（版本号待用户确定）

- [ ] 等学习云提供班级作业清单与作品所属作业的数据；未提供前不在 provider 构造假数据。
- [ ] 接入学习云作业与作业作品归属：补客户端类型、读取、缓存/错误映射与测试。
- [ ] 对外提供稳定只读接口：班级作业列表与按作业读取作品；作品带作业与班级归属。
- [ ] 保持现有 `/portfolios`、`/learners/...`、`/content` v4、报名、支付、钱包与身份接口不破坏。
- [ ] 不做：不持作品数据、不接 Gitea token、不缓存作品字节、不做作品写操作。
- [ ] 正式版 tag 与 GitHub Release 需用户发令；发布后回读 qtclass FC 与公网网关。

### R3「我的作品」（版本号待用户确定）

- [ ] 等作业与作品归属正式版上线、身份云 `sub` 与学习云 `learner_id`/slug 映射就绪后再启动。
- [ ] 不在 provider 硬编码学员对照表。

## 预发布版

### 已发布

`v0.6.1-alpha.1..5` → `v0.6.1-beta.1` → 正式版 `v0.6.1`（2026-12-28，跳过 rc，用户发令）；当前无未收口预发布版；该批 tag 与 GitHub Release 已齐（正式版非 Pre-release，alpha/beta 为 Pre-release），Deploy run `52340838721` success、线上回读已完成。

### 下一批（版本号待用户确定）

- [ ] alpha：完成作业与作品归属的客户端接入与单测；`gofmt -l .` 无输出、`go vet ./...`、`go test ./... -count=1` 通过后发布并回读。
- [ ] beta：完成 handler/路由联调与线上回读；检查错误映射、缓存与旧接口回归。
- [ ] rc 与正式版 tag 需用户发令；只收阻塞缺陷。
- [ ] 跨仓网关新增路由的生产变更需用户单独发令。
- 出口：新接口在 qtclass FC 与公网网关回读通过，现有 `/portfolios`、`/content` v4、报名、支付、钱包、身份无回归。
