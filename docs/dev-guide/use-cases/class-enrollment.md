# 班级报名用例（provider）

> 本文件是用例正本：只写这一个业务功能的完整步骤与现状；规划与批次见 [`../../src/provider/TODO.md`](../../src/provider/TODO.md)。

## 0. 本轮独立判断（2026-12-31，可被推翻）

1) 报名不收费：报名步骤里不设下单与支付分支。理由——学习云班没有价格字段（quota 只是自由文本），费用权威在 qtcloud-pay 商品目录且以课时为单位；报名是成员资格关系，计费是消费，两者事实源不同。
2) 报名与付费不要求原子：本用例里不设撤销/退款补偿。理由——报名写学习云、扣费走支付云，两者不共享状态、不在同一次交易；强行绑定只会造出补偿点而没有业务收益。真正需要原子的是「扣课时费 + 记出勤」，那属于另一个用例（课时消费），不在本文件。
3) 取消与退课窗口：`recruiting` 阶段学员可自助取消（无扣费、无退款）；`running` 阶段取消走班级管理者（admin 入口），学员端不提供；`closed` 不可取消。已消耗课时不退；未消耗且已扣费的部分按支付云退款流水退回钱包。理由——未开班无沉没成本且学习云已用 recruiting 表达可报名窗口；开班后退课涉及教学进度与已消耗课时，自助会绕过教师；只退未消耗避免套利。
4) 名额不自己判：`quota` 是自由文本，provider 不机判满额，满额与不可报名交给学习云返回的 409（现有映射保留）。
5) 学籍校验：写学习云前用现成 `ListLearners` 建 sub→learner 索引校验，无学籍返回 403 且不写学习云；不硬编码对照表。
6) 幂等：不自建去重表（无本地存储），依赖学习云按 Bearer 的幂等；在用例里把「同 sub + 同班重复请求返回同一记录、created=false、不改状态」写成口径并用测试固定。
7) 成员可见性不新增视图：报名成功后可见性就是「自己的报名列表」+ 公开班级读面；不做新的成员名单视图，避免再造一份成员概念。

## 1. 参与者与目标

- 学员：用本人量潮账号报名一个可报名班级，知道是否报名成功、报名后能看到自己的报名列表与公开班级读面；报名本身不收费（课时消费另立用例）。
- provider：作为应用层执行这一个用例，编排鉴权、班级可报名状态与学籍校验、学习云报名写入、重复报名语义与取消规则、结果返回。
- 学习云：班级、报名记录与学籍的事实源；身份云：登录身份（`sub`）的事实源。
- 支付云：不在报名用例内（定价与扣费属于课时消费用例，见第 0 节第 1、2 条）。

## 2. 前置条件（每条给现状：已有/缺失 + file:line 证据）

- 报名入口与登录鉴权：已有——`src/provider/cmd/server/main.go:82` 注册 `POST /enroll` 并套 `requireAuth`；`src/provider/internal/auth/auth.go:73-100` 验签并注入 `Principal`。
- 请求体校验：已有——`src/provider/internal/handler/enrollment_cloud.go:56-64` 校验 body 与 `cohortId`。
- 报名唯一事实写入学习云：已有——`src/provider/internal/learn/client.go:390-399` 发 `POST /classes/{id}/enrollments`；provider 无本地存储。
- 班级存在与 `status=recruiting` 前置校验：缺失——`src/provider/internal/handler/enrollment_cloud.go:65` 直接调用学习云，`:158-181` 仅映射上游 404/409；`src/provider/internal/learn/client.go:156-174` 有 `ListClasses` 缓存读取但报名链路未使用；学习云状态枚举 `recruiting` / `running` / `closed`（`docs/api-references/provider.md:216`）。
- 名额不机判：已有口径/现状——`src/provider/internal/learn/client.go:45` `Quota string` 是自由文本；`docs/api-references/provider.md:206` 示例为 `"quota": "免费 3~5 名"`；报名 handler 无 `Quota` 读取（`enrollment_cloud.go` 无 `Quota|Price|amount|fee` 命中），满额与不可报名交给学习云 409（现有映射保留，判断见第 0 节第 4 条）。
- 身份与学籍校验：缺失——`src/provider/internal/handler/enrollment_cloud.go:52` 取登录主体，`:65` 透传调用方 Bearer；`src/provider/internal/learn/client.go:390-395` 原样转发；`src/provider/internal/learn/client.go:74-78,200-219` 有 `ListLearners` 全量读取与 `Learner.UserID`，但写入前未用其建 sub→learner 索引校验（后台读映射见 `enrollment_cloud.go:119-133`）。
- 幂等语义：已有（委托学习云，重复报名由上游返回 `created=false`）/ provider 无自身幂等键或落库——`src/provider/internal/handler/enrollment_cloud.go:50` 注释“学习云按 Bearer sub 记录，重复报名幂等”；`src/provider/internal/learn/client.go:385-399` 只转发 Bearer 与 classID，无幂等键字段；`enrollment_cloud.go:70-82` 用上游 `created` 区分 201/200。
- 费用与成员可见性：不属报名前置/已有既有读面——`src/provider/internal/handler/enrollment_cloud.go:51-82` 不调用支付，`pay.go:242-298`/`:337-359` 是独立支付入口；报名后可见性由 `POST/GET /enrollments`（`cmd/server/main.go:83` → `enrollment_cloud.go:86-105`）与公开班级读面 `GET /cohorts`/`GET /content`（`cmd/server/main.go:69-70`）承担，不新增成员视图（判断见第 0 节第 1、2、7 条）。

## 3. 主流程逐步表

| 步 | 动作 | 现在在哪（file:line 或「无」） | 状态（已有/缺失/不完整+一句说明） |
|:--|:--|:--|:--|
| 1 | 进入入口与鉴权 | `src/provider/cmd/server/main.go:82`（`POST /enroll` + `requireAuth`）；`src/provider/internal/auth/auth.go:73-100`（验签、注入 `Principal`）；`src/provider/internal/handler/enrollment_cloud.go:51-64`（取 `principal`、校验 body 与 `cohortId`） | 已有——入口、登录鉴权与请求体校验都在。 |
| 2 | 班级存在与可报名状态（`recruiting`；名额不机判） | `src/provider/internal/handler/enrollment_cloud.go:65`（直接交给学习云，无前置查询）；`:158-181`（仅映射上游 404/409）；`src/provider/internal/learn/client.go:156-174`（`ListClasses` 缓存可读但报名链路未用）；`client.go:43-45`（`Status`/`Quota` 字段）；`docs/api-references/provider.md:206,216`（`quota` 自由文本、状态三态） | 不完整——存在性/可报名状态依赖上游报错，`status=recruiting` 前置校验未做；`quota` 是自由文本，按第 0 节第 4 条不机判满额，满额沿用学习云 409。 |
| 3 | 身份与学籍校验（报名人以谁的身份写入） | `src/provider/internal/handler/enrollment_cloud.go:52`（取 `p.Subject`）、`:65`（透传原始 `Authorization`）；`src/provider/internal/learn/client.go:390-395`（Bearer 透传到学习云报名写入）；`client.go:74-78,200-219`（`ListLearners` 全量拉取，无按 sub 查询）；写入前校验：无（后台读映射见 `enrollment_cloud.go:119-133`） | 不完整——身份由调用方 Bearer 透传，写入前尚未用 `ListLearners` 建 sub→learner 索引校验；目标口径见第 0 节第 5 条。 |
| 4 | 不适用（报名不收费，费用在课时消费环节结算） | `src/provider/internal/handler/enrollment_cloud.go:51-82`（报名 handler 不读价、不调用支付）；`src/provider/internal/learn/client.go:39-53`（`Class` 无价格/费用字段，`Quota` 仅 `string`）；`docs/api-references/provider.md:197,206`（字段无价格，`quota` 示例「免费 3~5 名」）；定价在 `qtcloud-pay` 商品目录、以课时为单位：`src/provider/internal/handler/pay.go:99-121,123-175,239-299,460-469` | 不适用——报名步骤不设下单与支付分支；费用在课时消费用例结算（第 0 节第 1、2 条）。 |
| 5 | 学习云写报名（唯一事实写入） | `src/provider/internal/handler/enrollment_cloud.go:65-69`；`src/provider/internal/learn/client.go:390-399`（`POST /classes/{id}/enrollments`，Bearer 透传，返回 `Enrollment` 与 `Created`） | 已有——唯一报名写入落在学习云，provider 无本地存储。 |
| 6 | 由既有报名列表与公开班级读面承担，不新增成员视图 | `src/provider/cmd/server/main.go:83` `GET /enrollments` → `src/provider/internal/handler/enrollment_cloud.go:86-105`；公开班级读面 `src/provider/cmd/server/main.go:69-70` `GET /cohorts` / `GET /content` → `internal/handler/content.go:34` / `:29` | 已有（按第 0 节第 7 条）——可见性就是自己的报名列表 + 公开班级读面，不新增成员名单视图。 |
| 7 | 返回报名记录与重复报名语义，不含支付状态 | `src/provider/internal/handler/enrollment_cloud.go:70-82`（201/200 与 `enrollResponse{enrollment,created}`，无支付字段）；`:86-105`（`GET /enrollments` 当前登录人报名列表）；重复语义测试 `src/provider/internal/handler/enrollment_cloud_test.go:111-117` | 不完整——返回报名记录与 `created` 重复标记，不含支付状态；重复报名口径需按第 0 节第 6 条写测试固定。 |

## 4. 事务边界与补偿

- 唯一事实写入：第 5 步学习云 `POST /classes/{id}/enrollments`，证据 `src/provider/internal/learn/client.go:392-395`；provider 侧没有数据库事务或本地落库（`src/provider/` 目录 `.go` 无 `database/sql`/`gorm`/`sqlx`/事务调用）。
- 支付与报名谁是外部事实：报名事实在学习云（`src/provider/internal/learn/client.go:392-395`）；订单与支付事实在支付云（`src/provider/internal/handler/pay.go:298` 转发 `/orders`、`:359` 转发 `/pay`），但不在报名用例内；代码中两者互不调用（`enrollment_cloud.go:65-82` 无支付调用，`pay.go:242-298`/`:337-359` 无学习云报名调用）。
- 报名成功但支付失败：不适用（报名不发起支付）——`src/provider/internal/handler/enrollment_cloud.go:65-82` 拿到学习云结果即返回，不调用支付，本用例不设撤销/补偿（第 0 节第 1、2 条）。
- 支付成功但报名失败：不适用（扣费发生在课时消费，不在报名）——`src/provider/internal/handler/pay.go:242-298`/`:337-359` 与学习云报名无调用关系，本用例不设撤销/退款补偿（第 0 节第 2 条）。
- 课时消费的扣费与出勤原子性另立用例。
- 幂等现状：注释声明“重复报名幂等”（`src/provider/internal/handler/enrollment_cloud.go:50`），代码只把 `cohortId` 与调用方 `Authorization` 转发给学习云（`enrollment_cloud.go:56-65`、`src/provider/internal/learn/client.go:390-399`），provider 侧没有去重表或本地落库；响应按学习云 `created` 区分 201/200（`enrollment_cloud.go:70-82`）。口径（第 0 节第 6 条）：同 `sub` + 同班重复请求返回同一记录、`created=false`、不改状态，不自建去重表，并用测试固定。

## 5. 失败语义与权限

现有错误码映射：
- 请求体解码失败 → `400 {"error":"invalid body"}`（`src/provider/internal/handler/enrollment_cloud.go:56-60`）；缺 `cohortId` → `400 {"error":"cohortId required"}`（`:61-64`）。
- 无登录主体 → `401 {"error":"authorization_required"}`（`src/provider/internal/handler/auth.go:12-18`）；鉴权中间件缺/无效 token → `401 authorization_required`、过期 → `401 token_expired`（`src/provider/internal/auth/auth.go:76-92`）。
- 学习云 404 → `404 {"error":"cohort not found"}`（`enrollment_cloud.go:162-163`）。
- 学习云 409 → `409 {"error":"cohort not open for enrollment","status":"<ClassStatus>"}`（`enrollment_cloud.go:164-168`；上游 `status` 解析见 `src/provider/internal/learn/client.go:463-483`）。
- 学习云 400 → `400 {"error":"invalid body"}`（`:169-170`）；401 → `401 authorization_required`（`:171-172`）；403 → `403 {"error":"forbidden"}`（`:173-174`）；其他/无 APIError → `503 {"error":"content unavailable"}`（`:175-180`）。
- 重复报名：无独立“已报名”错误码；按学习云返回 `created=false` 走 `200`（`enrollment_cloud.go:70-82`；测试 `src/provider/internal/handler/enrollment_cloud_test.go:111-117` 断言重复返回 200 且 `created=false`）。
- 缺哪些错误/语义（按第 0 节判断）：无学籍 403 且不写学习云、写前 `status=recruiting` 前置校验错误、`admin` 取消入口与 `running`/`closed` 规则、重复报名幂等测试、课时消费用例另立——代码中尚缺；名额满额沿用学习云 409（不新增本端满额错误码）；费用/下单/支付错误不属报名用例（第 0 节第 1、2 条）；成员可见性不新增错误或视图（第 0 节第 7 条）。

谁能报名：
- 必须登录：`POST /enroll` 由 `requireAuth` 保护（`src/provider/cmd/server/main.go:82`），无令牌或无效令牌 401（`auth.go:76-92`、`handler/auth.go:12-18`）。
- 是否本人：请求体只接收 `cohortId`（`enrollment_cloud.go:56-64`），响应主体取 `p.Subject`（`:75-76`），实际写入用调用方 Bearer 透传给学习云（`:65`、`learn/client.go:390-395`）；目标是在写入前用 `ListLearners`（`learn/client.go:74-78,200-219`）建 sub→learner 索引校验，无学籍 403 且不写学习云（第 0 节第 5 条）。
- 班级状态：现状由学习云判定并返回 404/409，provider 映射（`enrollment_cloud.go:158-181`）；目标是写前读现有 `ListClasses` 缓存校验 `status=recruiting`（第 0 节第 4、TODO alpha.1）；`quota` 不机判，满额交学习云 409。
- 重复报名：依赖学习云返回 `created=false`，provider 用 200 返回（`enrollment_cloud.go:70-82`）；口径见第 0 节第 6 条，需测试固定。
- 取消报名：现状无入口（`cmd/server/main.go:82-84` 只有 `POST /enroll`、`GET /enrollments`、`GET /admin/enrollments`，无取消/删除报名入口）；目标口径见第 0 节第 3 条：`recruiting` 学员自助取消（无扣费、无退款），`running` 仅班级管理者 admin 入口，`closed` 不可取消；已消耗课时不退，未消耗且已扣费按支付云退款流水退回钱包。

## 6. 缺口清单（按步对齐）

| 缺口 | 归属 | 验收判据 |
|:--|:--|:--|
| 用例没有被收拢成一个显式函数（四跳分在路由、handler、client） | provider 补 | 有单一报名用例函数串联入口 → 前置校验 → 写学习云 → 返回；步骤与失败语义写在函数注释；既有 HTTP 契约不变 |
| 写学习云前 `status=recruiting` 前置校验缺失（当前依赖上游 404/409） | provider 补 | 读现有 `ListClasses` 缓存校验；非 `recruiting` 给稳定错误且不写学习云；mock 上游单测覆盖；名额满额仍交学习云 409 |
| 学籍校验缺失（写入前不校验 sub→learner） | provider 补 | 写学习云前用 `ListLearners` 建 sub→learner 索引；无学籍返回 403 且不写学习云；不硬编码对照表；单测覆盖 |
| 重复报名幂等语义未用测试固定（当前仅注释声明委托学习云） | provider 补 | 同 `sub` + 同班重复请求返回同一记录、`created=false`、不改状态；单测覆盖 200 与状态不变 |
| admin 取消入口缺失（`running`/`closed` 规则；未消耗已扣费退款流水未接） | provider 补（未消耗已扣费走支付云退款流水；若支付云无退款端点则等支付云退款端点） | `recruiting` 学员自助取消（无扣费、无退款）；`running` 仅 admin 入口可取消；`closed` 不可取消；已消耗课时不退；未消耗且已扣费按支付云退款流水退回钱包；单测覆盖三态与退款调用/桩 |
| 课时消费用例未立（扣课时费 + 记出勤原子性不在本文件） | provider 补 | 另立课时消费用例正本，定义报价/扣费/出勤与失败语义；本文件保持不引入下单/支付分支 |

## 7. 验收

- 端到端真实班级一次报名：对真实 `recruiting` 班级以登录学员调用 `POST /enroll`，断言 `201` 且响应 `created=true`、`subject` 为本人、`cohortId` 为目标班；随后 `GET /enrollments` 含该班，学习云有唯一报名记录。
- 重复报名：同一学员同一班再次 `POST /enroll`，断言 `200` 且 `created=false`、报名记录数不增、状态不改、记录内容与首次一致。
- 未登录：不带或带无效 `Authorization` 调用 `POST /enroll`，断言 `401 {"error":"authorization_required"}`，且学习云无新增报名记录；过期令牌断言 `401 {"error":"token_expired"}`。
- 班级不可报名：不存在班级断言 `404 {"error":"cohort not found"}`；非 `recruiting` 班级断言 `409 {"error":"cohort not open for enrollment","status":"<实际状态>"}`（或写前前置校验的稳定错误）；两者均无新增报名记录。
- 报名不收费/不发起支付：`POST /enroll` 成功路径前后，钱包余额、订单与扣费流水无新增、无支付调用，响应不含支付状态字段。
- 报名成功后的可见性：报名成功后 `GET /enrollments` 含该班，公开班级读面（`GET /cohorts`/`GET /content`）可读该班；不新增成员名单视图。
- 取消规则：`recruiting` 阶段登录学员可自助取消（无扣费、无退款）；`running` 阶段仅 admin 入口可取消、学员端无入口；`closed` 不可取消；已消耗课时不退，未消耗且已扣费部分产生支付云退款流水退回钱包。
