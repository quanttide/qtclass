# 班级报名用例（provider）

> 本文件是用例正本：只写这一个业务功能的完整步骤与现状；规划与批次见 [`../../src/provider/TODO.md`](../../src/provider/TODO.md)。

## 1. 参与者与目标

- 学员：用本人量潮账号报名一个可报名班级，知道是否需要付费、是否报名成功、报名后能看到/进入什么。
- provider：作为应用层执行这一个用例，编排鉴权、班级与学籍校验、付费分支、学习云报名写入、成员可见性与结果返回。
- 学习云：班级、报名记录与学籍的事实源。
- 身份云：登录身份（`sub`）的事实源；支付云：订单与支付的事实源。

## 2. 前置条件（每条给现状：已有/缺失 + file:line 证据）

- 报名入口与登录鉴权：已有——`src/provider/cmd/server/main.go:82` 注册 `POST /enroll` 并套 `requireAuth`；`src/provider/internal/auth/auth.go:73-100` 验签并注入 `Principal`。
- 请求体校验：已有——`src/provider/internal/handler/enrollment_cloud.go:56-64` 校验 body 与 `cohortId`。
- 报名唯一事实写入学习云：已有——`src/provider/internal/learn/client.go:390-399` 发 `POST /classes/{id}/enrollments`；provider 无本地存储。
- 班级存在与可报名状态：缺失（provider 无写入前置校验，仅依赖学习云写入时的错误映射）——`src/provider/internal/handler/enrollment_cloud.go:65` 直接调用学习云；`:158-181` 映射上游 404/409。
- 名额与费用口径：缺失——`src/provider/internal/learn/client.go:39-45` 的 `Class` 有 `Status`/`Quota` 字段，但报名链路未读取；`src/provider/internal/handler/pay.go:264-298` 的商品定价独立于报名。
- 身份与学籍校验：缺失——`src/provider/internal/handler/enrollment_cloud.go:52` 取登录主体，`:65` 透传调用方 Bearer；`src/provider/internal/learn/client.go:390-395` 原样转发；学籍映射只在后台读名单时使用（`enrollment_cloud.go:119-133`），写入前不校验。
- 幂等语义：已有（委托学习云，重复报名由上游返回 `created=false`）/ provider 无自身幂等键或落库——`src/provider/internal/handler/enrollment_cloud.go:50` 注释“学习云按 Bearer sub 记录，重复报名幂等”；`src/provider/internal/learn/client.go:385-399` 只转发 Bearer 与 classID，无幂等键字段；`enrollment_cloud.go:70-82` 用上游 `created` 区分 201/200。
- 付费与成员可见性前置条件：缺失——`src/provider/internal/handler/pay.go:242-298`/`:337-359` 是独立支付入口，与 `enrollment_cloud.go:65` 无调用关系；provider 全仓 grep `member|membership|visib|可见|成员` 无命中，无成员可见性入口。

## 3. 主流程逐步表

| 步 | 动作 | 现在在哪（file:line 或「无」） | 状态（已有/缺失/不完整+一句说明） |
|:--|:--|:--|:--|
| 1 | 进入入口与鉴权 | `src/provider/cmd/server/main.go:82`（`POST /enroll` + `requireAuth`）；`src/provider/internal/auth/auth.go:73-100`（验签、注入 `Principal`）；`src/provider/internal/handler/enrollment_cloud.go:51-64`（取 `principal`、校验 body 与 `cohortId`） | 已有——入口、登录鉴权与请求体校验都在。 |
| 2 | 班级存在与可报名状态（含名额/费用口径） | `src/provider/internal/handler/enrollment_cloud.go:65`（直接交给学习云，无前置查询）；`:158-181`（仅映射上游 404/409）；`src/provider/internal/learn/client.go:43-45`（`Status`/`Quota` 字段存在但报名链路未读）；费用口径：无（`src/provider/internal/handler/pay.go:264-298` 定价独立于报名） | 不完整——存在性/可报名状态依赖上游报错，名额与费用口径没有进入报名步骤。 |
| 3 | 身份与学籍校验（报名人以谁的身份写入） | `src/provider/internal/handler/enrollment_cloud.go:52`（取 `p.Subject`）、`:65`（透传原始 `Authorization`）；`src/provider/internal/learn/client.go:390-395`（Bearer 透传到学习云报名写入）；写入前学籍校验：无（后台读映射见 `enrollment_cloud.go:119-133`） | 不完整——身份由调用方 Bearer 透传，写入前没有 learner/slug 学籍校验。 |
| 4 | 需要付费时下单与支付 | 无（报名 handler 不调用支付；独立端点见 `src/provider/cmd/server/main.go:94` `POST /orders` → `src/provider/internal/handler/pay.go:242-298`、`main.go:96` `POST /pay` → `pay.go:337-359`，与 `enrollment_cloud.go:65` 无调用关系） | 缺失——报名步骤里没有“需要付费”条件、下单与支付步骤。 |
| 5 | 学习云写报名（唯一事实写入） | `src/provider/internal/handler/enrollment_cloud.go:65-69`；`src/provider/internal/learn/client.go:390-399`（`POST /classes/{id}/enrollments`，Bearer 透传，返回 `Enrollment` 与 `Created`） | 已有——唯一报名写入落在学习云，provider 无本地存储。 |
| 6 | 报名成功后的成员可见性（班级成员/可见范围） | 无（`grep -rniE 'member|membership|visib|可见|成员' src/provider --include='*.go'` 无命中；无成员/可见性读接口） | 缺失——报名成功后没有建立或返回班级成员可见性。 |
| 7 | 返回结果与可见状态 | `src/provider/internal/handler/enrollment_cloud.go:70-82`（201/200 与 `enrollResponse{enrollment,created}`）；`:86-105`（`GET /enrollments` 当前登录人报名列表） | 不完整——返回报名记录，但不返回支付状态、成员可见范围或后续可操作状态。 |

## 4. 事务边界与补偿

- 唯一事实写入：第 5 步学习云 `POST /classes/{id}/enrollments`，证据 `src/provider/internal/learn/client.go:392-395`；provider 侧没有数据库事务或本地落库（`src/provider/` 目录 `.go` 无 `database/sql`/`gorm`/`sqlx`/事务调用）。
- 支付与报名谁是外部事实：报名事实在学习云（`src/provider/internal/learn/client.go:392-395`）；订单与支付事实在支付云（`src/provider/internal/handler/pay.go:298` 转发 `/orders`、`:359` 转发 `/pay`）；代码中两者互不调用（`enrollment_cloud.go:65-82` 无支付调用，`pay.go:242-298`/`:337-359` 无学习云报名调用）。
- 报名成功但支付失败：今天无对应处理——`enrollment_cloud.go:65-82` 拿到学习云结果即返回，不调用支付；全仓 grep `compensat|rollback|refund|outbox|saga` 无命中。应有处置：不得留下单向生效；若业务要求报名与付费原子，应由 provider 用例负责撤销/补偿报名或将其置为待支付不可见；若不要求原子，应在用例中明确该状态并用测试固定（原子要求本身待产品确认，见第 6 节缺口）。
- 支付成功但报名失败：今天无对应处理——支付 handler 的失败/成功只在自己的响应路径返回（`pay.go:242-298`/`:337-359`），后续学习云报名 404/409 只在 `enrollment_cloud.go:158-181` 映射错误，无订单撤销或退款代码（grep `refund` 无命中）。应有处置：不得留下已扣款但无报名的状态；应由 provider 用例在报名失败时取消/退款或明确恢复路径（原子要求待产品确认）。
- 幂等现状：注释声明“重复报名幂等”（`src/provider/internal/handler/enrollment_cloud.go:50`），代码只把 `cohortId` 与调用方 `Authorization` 转发给学习云（`enrollment_cloud.go:56-65`、`src/provider/internal/learn/client.go:390-399`），provider 侧没有幂等键、去重表或本地落库；响应按学习云 `created` 区分 201/200（`enrollment_cloud.go:70-82`）。应有语义：同一学员 + 同一班级 + 同一幂等键只产生一条报名，重试返回既有记录（`created=false`）且不改变状态；成功重试与失败重试可区分；重复报名、取消报名/退课各有明确语义。

## 5. 失败语义与权限

现有错误码映射：
- 请求体解码失败 → `400 {"error":"invalid body"}`（`src/provider/internal/handler/enrollment_cloud.go:56-60`）；缺 `cohortId` → `400 {"error":"cohortId required"}`（`:61-64`）。
- 无登录主体 → `401 {"error":"authorization_required"}`（`src/provider/internal/handler/auth.go:12-18`）；鉴权中间件缺/无效 token → `401 authorization_required`、过期 → `401 token_expired`（`src/provider/internal/auth/auth.go:76-92`）。
- 学习云 404 → `404 {"error":"cohort not found"}`（`enrollment_cloud.go:162-163`）。
- 学习云 409 → `409 {"error":"cohort not open for enrollment","status":"<ClassStatus>"}`（`enrollment_cloud.go:164-168`；上游 `status` 解析见 `src/provider/internal/learn/client.go:463-483`）。
- 学习云 400 → `400 {"error":"invalid body"}`（`:169-170`）；401 → `401 authorization_required`（`:171-172`）；403 → `403 {"error":"forbidden"}`（`:173-174`）；其他/无 APIError → `503 {"error":"content unavailable"}`（`:175-180`）。
- 重复报名：无独立“已报名”错误码；按学习云返回 `created=false` 走 `200`（`enrollment_cloud.go:70-82`；测试 `src/provider/internal/handler/enrollment_cloud_test.go:111-117` 断言重复返回 200 且 `created=false`）。
- 缺哪些错误/语义：名额已满、需要付费但未支付/支付失败、学籍不存在或与登录身份不匹配、成员不可见/无权限、取消报名/退课、幂等键冲突、费用规则未配置——代码中均无对应错误码（报名 handler 仅上述映射；`grep` 未发现相关分支）。

谁能报名：
- 必须登录：`POST /enroll` 由 `requireAuth` 保护（`src/provider/cmd/server/main.go:82`），无令牌或无效令牌 401（`auth.go:76-92`、`handler/auth.go:12-18`）。
- 是否本人：请求体只接收 `cohortId`（`enrollment_cloud.go:56-64`），响应主体取 `p.Subject`（`:75-76`），实际写入用调用方 Bearer 透传给学习云（`:65`、`learn/client.go:390-395`）；provider 不在写入前校验登录身份与学习云 learner_id/slug 的对应关系。
- 班级状态：由学习云判定并返回 404/409，provider 映射（`enrollment_cloud.go:158-181`）；provider 无写入前状态查询。
- 重复报名：依赖学习云返回 `created=false`，provider 用 200 返回（`enrollment_cloud.go:70-82`）。
- 取消报名：无（`cmd/server/main.go:82-84` 只有 `POST /enroll`、`GET /enrollments`、`GET /admin/enrollments`，无取消/删除报名入口）。

## 6. 缺口清单（按步对齐）

| 缺口 | 归属 | 验收判据 |
|:--|:--|:--|
| 用例没有被写成一处可执行流程（四跳分在路由、handler、client，串起来也不成用例） | provider 补 | 有单一报名用例入口串联第 1–7 步，步骤可读可测；既有 HTTP 契约不变 |
| 班级存在/可报名状态前置校验与名额口径缺失（当前只映射上游错误） | provider 补 | 非 `recruiting` 与满额在写学习云前被识别并返回稳定错误；单测覆盖 |
| 费用口径与收费条件未定义（哪些班/课程需付费、费用多少） | 产品待定 | 产品给出规则后，用例有明确付费分支与错误码 |
| 身份与学籍校验缺失（写入前不校验 learner/slug 与登录 `sub` 对应） | provider 补 | 无学籍或映射失败不写学习云并返回明确错误；本人只以自身身份报名 |
| 需要付费时下单与支付步骤未接入（报名与支付互不调用） | provider 补 | 需要付费的班必须走订单/支付成功路径；无需付费的班显式跳过；单测覆盖两条分支 |
| 报名与付费是否原子及两种失败路径的处置未定义（代码无补偿/退款） | 产品待定 | 产品确认原子要求后，报名成功支付失败、支付成功报名失败均有明确状态与断言 |
| 幂等键来源与重试语义未落成代码（仅注释声明委托学习云） | provider 补 | 同一学员+班级+幂等键重复请求返回同一记录/`created=false`，重试不改状态；单测覆盖 |
| 报名成功后的成员可见性（班级成员/可见范围）无写入口与读面 | provider 补 | 报名成功后成员可见性读面返回该学员可达范围；未登录/非成员不可见 |
| 取消报名/退课语义缺失（无入口、无补偿规则） | 产品待定 | 产品定取消窗口与退款规则后，用例有取消步骤与接口验收 |

## 7. 验收

- 端到端真实班级一次报名：对真实 `recruiting` 班级以登录学员调用 `POST /enroll`，断言 `201` 且响应 `created=true`、`subject` 为本人、`cohortId` 为目标班；随后 `GET /enrollments` 含该班，学习云有唯一报名记录。
- 重复报名：同一学员同一班再次 `POST /enroll`，断言 `200` 且 `created=false`、报名记录数不增、记录内容与首次一致；幂等键重试同样返回既有记录。
- 未登录：不带或带无效 `Authorization` 调用 `POST /enroll`，断言 `401 {"error":"authorization_required"}`，且学习云无新增报名记录；过期令牌断言 `401 {"error":"token_expired"}`。
- 班级不可报名：不存在班级断言 `404 {"error":"cohort not found"}`；非 `recruiting` 班级断言 `409 {"error":"cohort not open for enrollment","status":"<实际状态>"}`；两者均无新增报名记录。
- 支付失败后不产生报名：对需要付费的班调用报名/支付流程并让支付返回失败或超时，断言最终无“报名成功且成员可见”的记录（按用例定义保持未报名或待支付不可见，不得留下单向生效的报名）。
- 报名成功后成员可见性可读：报名成功后以报名人身份读成员可见性，断言 `200` 且可见范围包含该学员；未登录或非成员读取断言不可见/拒绝；结果与报名成功状态一致。
