# qtclass-provider TODO

本文件只写 provider 的预发布节奏与当前批可勾选细单；业务定位与正式版规划见 [`ROADMAP.md`](ROADMAP.md)，施工约定见 [`CONTRIBUTING.md`](CONTRIBUTING.md)，现状见 [`STATUS.md`](STATUS.md)，历史见 [`CHANGELOG.md`](CHANGELOG.md)，规划决策理由见 [2026-12-31 应用层定性（用户批评原话）与本轮核对](../../docs/dev-guide/provider.md#2026-12-31-应用层定性用户批评原话与本轮核对)。版本号由用户拍板，改动只在这一处。

## 当前正式版基线

- 正式版：`provider/v0.6.1`（2026-12-28），版本源与 tag 一致。
- 已发序列：`v0.6.1-alpha.1..5` → `v0.6.1-beta.1` → `v0.6.1`（跳过 rc，用户发令）；历史见 [`CHANGELOG.md`](CHANGELOG.md)。
- 发布授权照仓根 CONTRIBUTING 与 AGENTS：alpha/beta 本地闸门绿即发 tag 并回读；rc.1、正式 tag、网关生产变更、terraform、submodule 指针需发令。

## 预发布序列表

| 版本 | 范围 | 出口判据 |
|:--|:--|:--|
| v0.6.2-alpha.1（当前批） | 班级报名用例落地（先文档后代码，行为不破坏既有端点） | 用例文档落定（含第 0 节判断）；报名用例收拢成一个显式函数；写前 `status=recruiting` 与学籍校验、admin 取消入口（`running`/`closed` 规则）、重复报名幂等测试完成；既有端点无回归；闸门绿并发 tag 回读 |
| v0.6.2-alpha.2 | 作业与作品归属透传（等学习云数据） | 新端点线上 200/401 符合预期；零新增投影单测在 CI 跑过；既有契约无回归 |
| v0.6.2-alpha.3 | 字段溯源表与正名 | 溯源表行数等于对外字段数；无理由变换逐条处置；测试全绿 |
| v0.6.2-alpha.4 | 权限与 Source 收口 | 管理员判定矩阵覆盖 4 种组合；Source 拆读写；`go vet`/`go test` 全绿 |
| v0.6.2-beta.1 | 冻结端点/字段/错误码；lite 用新端点联调；网关登记两条新路由（需发令）；文档成稿；发 beta.1 并回读 | Deploy Provider 结论 success，qtclass FC 与网关回读通过 |
| rc.1 | 只修阻塞缺陷 | 发令后发；阻塞缺陷清零，全量回归通过 |
| v0.6.2 | 发令后切版本字段、CHANGELOG 正式节、tag、生产发布与三层指针 | 发令完成；生产发布与回读通过；三层指针更新并回读 |

## v0.6.2-alpha.1（当前批）班级报名用例落地

- [ ] 用例文档落定：`docs/dev-guide/use-cases/class-enrollment.md`（含第 0 节判断）。验收：含参与者与目标、前置条件、主流程逐步表、事务边界与补偿、失败语义与权限、缺口清单、验收，且每步现状都有 `file:line` 或「无」。
- [ ] 报名用例收拢成一个显式函数（入口 → 前置校验 → 写学习云 → 返回），步骤与失败语义写在函数注释里。验收：函数一处可读完整流程，既有 HTTP 契约与行为不破坏。
- [ ] 写学习云前校验：`status=recruiting`（读现有 `ListClasses` 缓存）与学籍（`ListLearners` 索引），失败给稳定错误码且不写学习云；名额交给学习云 409。验收：mock 上游单测覆盖非 `recruiting`、无学籍与满额 409，失败均不写学习云。
- [ ] admin 取消报名入口（`running`/`closed` 规则按第 0 节第 3 条），未消耗已扣费部分走支付云退款流水（如支付云无退款端点则写「等支付云退款端点」并在缺口表标出）。验收：`recruiting` 学员可自助取消、`running` 仅 admin、`closed` 拒绝；未消耗已扣费产生退款流水或明确阻塞项。
- [ ] 重复报名幂等语义写成测试（`200` + `created=false`、不改状态）。验收：重复请求单测断言记录数不增、状态不变。
- [ ] 不做：报名不引入下单/支付分支；不新增成员名单视图；不建去重表。
- [ ] 回归：既有 `/portfolios`、`/learners/...`、`/content` v4、报名、支付、钱包、身份的测试全绿。
- [ ] 闸门与发布：`gofmt -l .` 无输出、`go vet ./...`、`go test ./... -count=1` 通过；本地构建镜像起得来；发 `provider/v0.6.2-alpha.1` 单独推 tag，盯 Deploy Provider run 结论，回读 qtclass FC 报名链路（成功/重复/未登录/不可报名）与受保护端点 401。

出口判据：用例文档与第 0 节判断落定；报名用例函数、`recruiting`/学籍前置校验、admin 取消、幂等测试完成；既有契约无回归；线上回读符合预期。

## v0.6.2-alpha.2 作业与作品归属透传（等学习云数据）

- [ ] 学习云客户端补作业与作品归属：`internal/learn/client.go` 新增类型与读取（班级作业清单、按作业的作品列表），走既有 `do`/`upstream` 与缓存陈旧降级；错误映射照既有 `APIError`。验收：mock 上游单测覆盖 200/404/409/5xx，字段逐个对上学习云响应。
- [ ] 对外两条只读端点：`GET /classes/{classId}/assignments` 与 `GET /assignments/{assignmentId}/works`，挂在 `cmd/server/main.go` 既有装配处，鉴权照现有 `requireAuth`/`requireAdmin` 约定（公开只读不写）；在 `internal/handler` 新增文件。验收：状态码、空数组而非 null、未登录/无权各一例。
- [ ] 零新增投影硬约束：出站结构只映射学习云已有字段，不合成、不补齐、不猜默认值；逐字段在 alpha.3 的溯源表登记。验收：单测断言响应键集合等于学习云字段集合的子集，多一个键即失败。
- [ ] 回归：既有 `/portfolios`、`/learners/...` 档案与内容代理、`/content` v4、报名、支付、钱包、身份的测试全绿。
- [ ] 文档：`docs/api-references/provider.md` 增两条端点；未上线前不写成当前产品事实，标规划中。
- [ ] 闸门与发布：`gofmt -l .` 无输出、`go vet ./...`、`go test ./... -count=1` 通过；本地构建镜像起得来；发 `provider/v0.6.2-alpha.2` 单独推 tag，盯 Deploy Provider run 结论，回读 qtclass FC 新路径 200 与受保护端点 401。

出口判据：新端点线上 200/401 符合预期；零新增投影的单测在 CI 里跑过；既有契约无回归。

## v0.6.2-alpha.3 字段溯源表与正名

- [ ] 在 `docs/dev-guide/provider.md` 新增「字段溯源表」：每行 `对外字段 | 来源（哪朵云的哪个字段） | 变换（直取/改名/回退/合成） | 理由`。覆盖现有 `/portfolios`、`/content` v4、两条新端点的全部字段。
- [ ] 审计点名的无理由变换逐条处置（补理由或删）：`stages` 缺失合成 `all/课时`、`stages` 外课时合成 `other/其他`、Studio `meta` 只给 `modules` 数量、`courseKey` 用 `Name` 回退、`studioLessonOf` 只投四字段、Lite `Modules` nil 改空数组、课时 `Title` 回退 `LiteID`、`steps` 为空造课件块。
- [ ] `ContentVersion` 注释正名为「载荷 schema 版本」并写明它只约束前置渲染、不是领域契约（值仍 4，字段名不动）。
- [ ] 删死常量 `internal/content/cloud.go` 的 `upstreamFailureCooldown`（无引用）。

验收：溯源表行数等于对外字段数（脚本核对）；每处变换要么有理由要么已被删；`go test` 全绿。

## v0.6.2-alpha.4 权限与 Source 收口

- [ ] 权限去掉 token roles 短路，统一以 `/userinfo` 为唯一事实源并加短缓存；删掉与代码矛盾的注释；补一条「token 有 admin 而 `/userinfo` 不可达」的回归测试，明确结果。
- [ ] `Source` 拆成读接口与写接口（内部重构，路径与字段不动）。

验收：管理员判定矩阵测试覆盖 4 种组合；`Source` 拆读写后既有测试全绿；`go vet`/`go test` 全绿。

## v0.6.2-beta.1

- [ ] 冻结端点/字段/错误码；lite 用 provider 新端点联调；网关登记两条新路由（生产变更需发令）；文档成稿；发 beta.1 并回读。

## rc.1 与 v0.6.2

- [ ] rc.1 只修阻塞、发令后发；v0.6.2 发令后切版本字段、CHANGELOG 正式节、tag、生产发布与三层指针。

## 不做

- 不构造假数据（学习云数据未就绪时只本地提交不发 tag）。
- 不改 `ContentVersion` 值。
- 不动既有端点。
- 不新建通用用例框架（跨资源动作数量与归属未确认，见决策记录第 5 节）；但每个对外业务功能必须有显式用例（报名、作业透传、我的作品）。
- 不新增投影。
- 不顺带改别的 scope 版本。

## 待定

- 学习云尚未提供班级作业清单与作品所属作业数据（[`STATUS.md`](STATUS.md) 记为当前缺口），数据一到即从 alpha.2 起跑。
