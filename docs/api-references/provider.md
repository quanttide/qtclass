# Provider API 参考

qtclass provider 的 HTTP 接口清单。qtclass 是客户端唯一依赖的服务端：上游聚合课程云（qtcloud-course）的课程/课时/示例/学年字典、学习云（qtcloud-learn）的班级/报名/学习进度/学员作品、身份云（qtcloud-auth）的账号信息，并代理支付（qtcloud-pay）；向 Lite / Studio / Site / CLI 与跨服务调用方交付内容契约、报名与学习通道，以及学员作品稳定只读接口。本服务不设任何独立存储（无侧车）——所有数据以所属云为准。原众包任务面（`/tasks` 与 `/content` 的 `tasks` / `taskProgress`）已随 Lite 实践页下线。

## 通用约定

- 请求与响应均为 JSON；错误响应统一为 `{"error":"..."}`（个别接口附带补充字段，见各接口）；
- 状态码：200 成功、201 新建、400 参数非法、401 未认证、403 无权限、404 资源不存在、409 状态冲突、500 服务端错误、502 身份上游不可用、503 内容不可用；
认证：只读接口（`/courses`、`/content`、`/cohorts`、`/portfolios`、`/learners/{learnerSlug}/portfolios/{workSlug}` 及作品 content）与 `/healthz` 无需认证。

`/me`、`/enroll`、`/enrollments`、`/admin/enrollments`、`/admin/cohorts/{id}` 以及支付代理路由（`/wallet*`、`/orders`、`/pay*`、`/admin/wallet/*`）需 Bearer 访问令牌，其中 `/admin/*` 需 `role=admin`。
- 鉴权方式：令牌经本地 RS256 验签（公钥来自身份云 `/jwks`），`sub` 取自令牌；管理端 `role=admin` 由身份云 `/userinfo` 判定（访问令牌当前不带角色 claim）；长期令牌（`qtpat_`）不走本地验签。
- 数据来源：课程内容与学年字典读课程云，班级、报名、学习进度与学员作品读学习云；本地夹具只替换课程云导出。qtclass 不存副本、无侧车。
- 学习云读接口：60 秒缓存、超时 5 秒、失败陈旧降级。

## 内容接口（只读，无需认证）

以下接口专供课堂展示与 Studio 编排读取，数据事实源在课程云与学习云的对应端点；qtclass 只做白名单装配与字段投影，不保存副本。

### 课程目录

```http
GET /courses
```

Studio 课程列表的数据源形态。课程与课时实体（含展示字段与阶段编排）均来自课程云，按 `Course.stages` 编排：

```json
{
  "courses": [
    {
      "id": "production-internship",
      "name": "生产实习",
      "online": true,
      "icon": "🏭",
      "badge": "生产实习 · 微型创业",
      "badgeClass": "capstone",
      "desc": "走进真实业务",
      "meta": { "modules": 4 },
      "stages": [
        {
          "id": "weeks",
          "name": "四周任务",
          "lessons": [
            { "id": "production-internship-first-tasks", "title": "第一周：四条业务线各试用一遍" },
            { "id": "production-internship-week2-proposal", "title": "第二周：提案" }
          ]
        }
      ]
    }
  ]
}
```

字段说明：

- `id`：课程键，后续接口的路径参数；
- `name`：显示名（课程云 `title`，缺省回退课程键）；
- `online`：课堂货架上架开关，来自课程云 `Course.online`；目录只返回 `online=true` 的课程；
- `desc`：课程云描述；
- `stages`：阶段编排，来自课程云 `Course.stages`；无编排但有课时时，合成单阶段 `{id:"all", name:"课时"}`；
- `lessons[].duration` / `lessons[].type`：来自课程云 `Lesson` 实体字段，可缺省；
- `icon` / `badge` / `badgeClass` / `meta`：装饰与编排元数据，来自课程云 `Course` 实体，可缺省，由客户端缺省兜底；`meta.modules` 只取可核对的模块数，不存在的时长、在学人数不下发。

组装规则：

- 只返回课程云 `Course.online=true` 的课程；展示元数据不设出门槛，缺省由客户端兜底；
- 课时归属按课程键匹配，只下发属于该课程的课时；没有课程云 `stages` 且无课时的课程 `stages` 为空数组。

以上为课程目录的装配口径。

### Lite 内容载荷

```http
GET /content
```

Lite 页面的内容载荷——学年字典、课程、班级、示例、课时五类一次拿全（`levels` 来自课程云 `GET /levels`，`cohorts` 来自学习云 `GET /classes`）：

```json
{
  "version": 4,
  "levels": [
    { "key": "大一", "sortOrder": 1 },
    { "key": "大二", "sortOrder": 2 },
    { "key": "大三", "sortOrder": 3 },
    { "key": "大四", "sortOrder": 4 },
    { "key": "研一", "sortOrder": 5 },
    { "key": "研二", "sortOrder": 6 }
  ],
  "courses": [
    {
      "id": "vibe-coding",
      "sourceCourseId": "<课程云 Course.id>",
      "name": "AI编程",
      "slug": "vibe-coding",
      "level": "大一",
      "audience": "不会写代码、想把想法做成能玩的东西的人",
      "description": "借助 AI 助手的编程方式，零基础也能产出可用代码。",
      "summary": "借助 AI 助手的编程方式，零基础也能产出可用代码。",
      "modules": ["照着做", "换个壳", "自己设计", "拿出去"],
      "online": true
    }
  ],
  "cohorts": [],
  "examples": [],
  "lessons": [
    {
      "id": "production-internship-first-tasks",
      "sourceLessonId": "<课程云 Lesson.id>",
      "name": "production-internship-first-tasks",
      "course": "production-internship",
      "status": "published",
      "sortOrder": 1,
      "kicker": "生产实习 · 第 1 周",
      "phase": "四周任务",
      "lede": "这一周不考技能，只摸底……",
      "content": {
        "id": "<课程云 Lesson.id>",
        "courseId": "<课程云 Course.id>",
        "title": "第一周：四条业务线各试用一遍",
        "description": "四份测评是必做任务……",
        "status": "published",
        "criteria": ["<课时级 Criterion.id>"]
      },
      "scenes": [
        {
          "id": "<Criterion.id>",
          "lessonId": "<课程云 Lesson.id>",
          "title": "领任务：四个测评是必做，不是四选一",
          "slug": "…",
          "body": "Markdown 正文……",
          "choices": [],
          "sortOrder": 1,
          "criteria": ["<场景级 Criterion.id>"]
        }
      ],
      "criteria": [
        {
          "id": "<Criterion.id>",
          "lessonId": "<课程云 Lesson.id>",
          "title": "完成课时",
          "description": "完成本课时全部场景"
        }
      ],
      "steps": [
        {
          "num": 1,
          "title": "领任务：四个测评是必做，不是四选一",
          "do": "按课程说明完成本周测评……",
          "blocks": [
            { "kind": "note", "label": "四个站与各自的主路径", "lines": ["……"] }
          ]
        }
      ],
      "tip": "……",
      "foot": "……"
    }
  ]
}
```

字段说明：

- `version`：内容载荷契约版本，当前 `4`；v4 为学年模型（课程单一学年 `level` + `levels` 学年字典，`track` / `difficulty` 退场，不设 v3 兼容期）。
- Lite 按 `version` 判断能否渲染；版本不认识时页面给提示，不猜字段。
- `levels`：学年字典（课程云 `GET /levels` 的投影：`key` / `label?` / `sortOrder`，按 `sortOrder` 升序）。
- Lite 按 `levels` 分组，标题取 `label ?? key`；字典外学年（含空值）不判载荷非法，由 Lite 归尾降级。
- `courses` / `lessons`：按白名单装配（见下）；课堂课程/课时带自身 `id` 与课程云来源 `sourceCourseId` / `sourceLessonId`；
- Lite 侧课时 `id` 为兼容旧深链使用课程云 `Lesson.liteId` 别名（如 `hello-world`）；跨系统关联一律用 `sourceLessonId` / `content.id`（课程云 `Lesson.id`）；
- `courses[].level`：学年字典 `key`（取自课程云 `Course.level`），空值表示未指定学年；
- `courses[].description`：课程简介，取自课程云 `Course.description`；`courses[].summary` 是兼容旧 Lite 的别名，值相同；
- `cohorts`：学习云 `GET /classes` 的班级实体原样下发（核心字段与展示投影 `note` / `sections` 都来自学习云）。
- 报名入口只有一条：学习云报名（`POST /enroll` → `POST /classes/{id}/enrollments`）；外部报名链接 `signup` 已下线，云端班级数据不再携带。
- `examples`：课程云 `Course.examples` 实体的展示投影（装配时补上 `course` 键，只汇总已上架课程）。
- 众包任务面已下线：载荷不再有 `tasks` / `taskProgress`（两个键均已移除）。

组装规则（课堂货架白名单）：

- 课程：课程云 `Course.online=true` 才下发；展示与编排字段直接取自课程实体（`level` 学年、`audience`、`modules`、`description` → `description`/`summary`）。
- 旧字段 `track` / `difficulty` 已退场。
- 课时：课程云 `Lesson.status=published` 才下发——`draft` 课时不下发，列表与深链都取不到；
- `lessons[].content / scenes / criteria` 为课程云课时内容（`LessonContent / Scene / Criterion`），场景与验收随课程云下发；
- `lessons[].steps` 为课堂侧展示步骤（来自课程云 `Lesson.steps`，含 `blocks`），用于课堂 Lite 的分步正文与复制块；空时回退为课件提示；
- `lessons[].status` 取自课程云 `Lesson.status`（能出现在载荷里的都是 `published`）；
- `lessons[].sortOrder` 是课堂课时顺序，直接沿用课程云 `/lessons` 的返回顺序（课程蓝图摊平：章序 → 章内序）。
- qtclass 不再按 `Course.stages` 重排（`stages` 只用于 Studio 阶段编排）；课堂 Lite 按 `sortOrder` 排序，缺省时退回短名排序。

内容载荷的字段与装配规则如上。

### 班级

```http
GET /cohorts
```

班级载荷（招生状态、限额、报名窗口）。全部字段（`id` / `course` / `name` / `status` / `start` / `quota` / `window` / `apply` / `note` / `sections` / `created_at` / `updated_at`）直接取自学习云 `GET /classes` 并原样下发。报名入口统一为 `POST /enroll`，载荷不带外部报名链接 `signup`：

```json
[
  {
    "id": "ai-programming-1",
    "course": "vibe-coding",
    "name": "首期",
    "status": "recruiting",
    "quota": "免费 3~5 名",
    "window": "免费班 11 月 23 日起开放",
    "apply": "按第 1 课交成品：自己上线的游戏网址，附一段制作说明"
  }
]
```

响应用途如下：

- 报名守卫由学习云按 `id` 与 `status` 判定（见 `POST /enroll`），其余字段透传给客户端；
- `status` 为 `recruiting` 的班才可报名；三态取值 `recruiting` / `running` / `closed`。

## 学员作品（公开只读，qtclass 稳定集成契约）

学员作品面提供列表、单件档案与内容流三个只读接口。

学员作品的事实源在 qtcloud-learn（其背后是 Gitea `quanttide-class` 作品仓）。qtclass provider 经 `internal/learn` 集成后，对 lite / studio / cli 与跨服务调用方提供**统一、稳定的 qtclass 接口与 DTO**；学习云字段或域名演进由集成层吸收。以下接口均无需认证、只读，错误体为 qtclass 扁平 `{"error":"<code>"}`。

> 组织依赖：Lite 学习功能按“班级 → 作业 → 作品”组织。当前 `/portfolios` 只带 `class_id/class_name`，尚无作业归属；学习云与 provider 需先补班级作业清单与作品归属（`assignment`）契约，Lite 不在前端把全站作品自行按作业分组。

以下三个接口的契约如下。

### 作品集列表

```http
GET /portfolios?class_id={classId}&learner_slug={slug}&limit={n}
```

查询参数：

- `class_id`：按班级内部 id 精确过滤（可选）
- `learner_slug`：按学员公开 slug 过滤（可选）；未知 slug 返回 `200 []`
- `limit`：正整数，默认 `100`、上限 `500`；非法值返回 `400 {"error":"invalid limit"}`

返回 qtclass `Portfolio` 数组（字段稳定）：

```json
[
  {
    "id": "learner-01-lijiehan-06",
    "learner_id": "learner-01-lijiehan",
    "learner_slug": "lijiehan",
    "learner_name": "李婕菡",
    "class_id": "ai-programming-1",
    "class_name": "AI编程班",
    "title": "连连看 ONET",
    "state": "已完成",
    "slug": "lianliankan-onet",
    "hosted_url": "/learners/lijiehan/portfolios/lianliankan-onet/content/index.html",
    "content_kind": "html",
    "entry_path": "index.html",
    "link_status": "unknown"
  }
]
```

- 集成层优先读取学习云 `GET /portfolios`（provider `v0.1.1-beta.1` 契约，自带 `learner_slug/name`）；上游为旧版本返回 404 时自动回退 `GET /artifacts`，并在 qtclass 侧用 60 秒缓存 + 陈旧降级、按条件做内存过滤。
- 公开投影不含 `note`、`user_id`、`artifact_refs`、`proposal_ref`、`check_detail`、`source_url` 等内部字段。

以上为列表投影规则；按 slug 读单件作品见下。

### 单件作品档案

```http
GET /learners/{learnerSlug}/portfolios/{workSlug}
```

返回单件 qtclass `Portfolio`；学员或作品不存在返回 `404 {"error":"portfolio not found"}`（不区分内部细节）。

### 作品内容（流式代理）

```http
GET /learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}
```

内容代理的响应约定：

- 经学习云 content 端点（最终读 Gitea raw）**流式透传** HTML/JS/CSS/图片/视频等字节，qtclass 不缓冲整文件、不持有 Gitea 凭据；
- 透传上游 `Content-Type`、`Cache-Control`、`ETag/Last-Modified`、`Content-Range` 等（逐跳头除外）。
- 统一补 `Content-Disposition: inline` 与 `X-Content-Type-Options: nosniff`；
- 上游 404 透传为 404；传输/上游 5xx 映射为 `502 {"error":"content unavailable"}` / `{"error":"learn unavailable"}`，不泄漏上游 token 或内网地址。

内容代理的透传与错误映射如上。

## 身份与报名（需认证）

以下接口需要有效的 qtcloud-auth 访问令牌。qtclass 负责校验令牌并把报名写入转发给学习云；账号资料以身份云返回为准。

### 当前登录人

```http
GET /me
Authorization: Bearer <token>
```

接口语义：读取当前令牌对应账号。

返回身份云 `/userinfo` 的账号对象（字段与身份云一一对应）：

```json
{
  "sub": "user-001",
  "username": "alice",
  "email": "alice@example.com",
  "nickname": "Alice",
  "picture": "https://…",
  "role": "",
  "updated_at": "…"
}
```

- 令牌有效性由鉴权中间件本地 RS256 验签；账号资料仍回查身份云 `/userinfo`，`role` 为平台角色（`admin` 或空）；
- 认证失败见下方「认证失败口径」。

报名相关接口见下。

### 报名一个班

```http
POST /enroll
Content-Type: application/json
Authorization: Bearer <token>

{ "cohortId": "ai-programming-1" }
```

报名行为：

- 代理学习云 `POST /classes/{id}/enrollments`，透传调用方 Bearer；报名身份取自身份云 `sub`；
- 只有 `status=recruiting` 的班能报，已开班 / 已结课一律拒绝并回实际状态；
- 幂等：同一人同一班重复提交返回既有记录，`created=false`，不堆积新记录。

新建返回 201：

```json
{
  "enrollment": { "subject": "user-001", "username": "alice", "cohortId": "ai-programming-1", "createdAt": "…" },
  "created": true
}
```

已报过返回 200，`created` 为 `false`。

错误响应：

| 状态码 | `error` | 触发 |
|--------|---------|------|
| 400 | `invalid body` / `cohortId required` | 请求体非法或缺 `cohortId` |
| 401 | 见「认证失败口径」 | 缺少或无效凭据 |
| 404 | `cohort not found` | 班级表无此班 |
| 409 | `cohort not open for enrollment` | 非招生中，响应附 `status` 为实际状态 |
| 503 | `content unavailable` | 学习云读不到或写入失败（不伪装成「班不存在」） |

以上为报名接口的错误映射。

### 我的报名

```http
GET /enrollments
Authorization: Bearer <token>
```

当前登录人的全部报名（代理学习云 `GET /enrollments`，按报名先后），判断「已报名」用：

```json
{ "enrollments": [ { "subject": "user-001", "username": "alice", "cohortId": "ai-programming-1", "createdAt": "…" } ] }
```

管理端报名视图见下，使用同一报名记录结构。

### 后台报名视图

```http
GET /admin/enrollments?cohortId=ai-programming-1    # cohortId 可选
Authorization: Bearer <token>
```

全量报名，需身份云 `role=admin`（普通登录账号 403）。代理学习云 `GET /enrollments`（`cohortId` 映射为 `class_id`），并借 `GET /learners` 把 `learner_id` 映射回身份云 `sub`（历史无身份账号的学习者回退为 `learner_id`）；同时回各班报名数：

```json
{
  "enrollments": [ { "subject": "user-001", "username": "alice", "cohortId": "ai-programming-1", "createdAt": "…" } ],
  "counts": { "ai-programming-1": 12 }
}
```

以下为返回字段与身份映射说明：

- `counts` 为各班报名数（班级 id → 条数），不受 `cohortId` 过滤影响；
- 管理员判定：先看令牌 claims 的 `roles`，无时回查身份云 `/userinfo` 取 `role`；本服务不维护管理员名单。

后台报名视图字段如上。

### 更新班级

```http
PUT /admin/cohorts/{id}
Content-Type: application/json
Authorization: Bearer <token>

{ "status": "running", "quota": "免费 5 名", "start": "" }
```

管理员局部更新一个班级：透传调用方 Bearer 调用学习云 `PUT /classes/{id}`；只改 body 中出现的字段（`course` / `name` / `status` / `start` / `quota` / `window` / `apply`）；未知字段 400；`start` / `quota` / `window` / `apply` 传空串表示清空；响应即学习云返回的班级实体（`signup` / `note` / `sections` 等展示字段随 Class 返回）。

状态三态只进不退、逐级迁移由服务端守卫：`recruiting → running → closed`，同状态提交（只改字段）合法。返回更新后的班级对象。

错误：

| 状态码 | `error` | 触发 |
|--------|---------|------|
| 400 | `invalid body` / `invalid status` | 请求体非法、未知字段、必填字段为空；状态不在三态内 |
| 401 | 见「认证失败口径」 | 缺少或无效凭据 |
| 403 | `admin required` | 非管理员 |
| 404 | `cohort not found` | 班级表无此班 |
| 409 | `invalid status transition` | 状态回退或跳级，响应附当前 `status` |
| 500 | `cohort not saved` | 学习云写入失败 |
| 503 | `content unavailable` | 上游读不到（不伪装成「班不存在」） |

### 认证失败口径

认证失败统一为 `{"error":"..."}`：

| 状态码 | `error` | 触发 |
|--------|---------|------|
| 401 | `authorization_required` | 缺少凭据、签名不符或令牌格式无效 |
| 401 | `token_expired` | 访问令牌已过期 |
| 502 | `auth_upstream_unavailable` | 身份云故障（仅 `/me` 资料与管理员角色回查 `/userinfo` 时；本地验签不产生 502） |

- 401 / 403 带 RFC 6750 `WWW-Authenticate`（缺凭据 `Bearer`，无效 / 过期按错误类型给 challenge）；
- 令牌撤销（`token_revoked`）本地验签无法识别——访问令牌是无状态 JWT，撤销在过期前不生效；
- 长期令牌（`qtpat_`）不走本地验签，认证一律 401。

认证失败的统一口径如上。

## 支付代理（qtcloud-pay）

需登录（`Authorization: Bearer <qtcloud-auth token>`）；provider 用 qtcloud-auth 服务账号（`client_credentials`）换取的短期服务 JWT 以 `Authorization: Bearer` 调用 qtcloud-pay，身份键取自身份云 `sub`（等于 pay `customer_id`）。支付代理未配置时路由回 `503` `{"error":"pay unavailable"}`，不影响既有接口。

### 钱包与订单

| 方法 | 路径 | 行为 |
|------|------|------|
| GET | `/wallet` | 查账户与余额；按 `customer_id = sub` 幂等查建账户 |
| GET | `/wallet/transactions` | 交易流水，透传 `limit` / `offset` |
| GET | `/wallet/coupons` | 优惠券列表 |
| GET | `/wallet/vouchers` | 代金券列表 |
| POST | `/orders` | 下单并结算，按商品目录取价（细则见下） |
| GET | `/orders/{id}` | 订单查询；非本人订单回 404 `order not found` |
| POST | `/pay` | 透传 qtcloud-pay `POST /pay` |
| GET | `/pay/query/{id}` | 映射到 qtcloud-pay `GET /query/{order_id}` |

以上为登录学员本人可用的钱包与订单路由，身份键固定为令牌 `sub`。

### 管理端与课堂消费

| 方法 | 路径 | 行为 |
|------|------|------|
| GET | `/learn/quote` | 课堂消费报价（细则见下） |
| POST | `/learn/consume` | 课堂消费扣费（细则见下） |
| POST | `/admin/wallet/coupons` | 按 `customer_id` 发优惠券（`role=admin`） |
| POST | `/admin/wallet/vouchers` | 按 `customer_id` 发代金券（`role=admin`） |
| GET | `/admin/wallet` | 管理员按 `customer_id` 查账户与余额 |
| GET | `/admin/wallet/transactions` | 管理员按 `customer_id` 查交易流水 |
| GET | `/admin/wallet/coupons` | 管理员按 `customer_id` 查优惠券 |
| GET | `/admin/wallet/vouchers` | 管理员按 `customer_id` 查代金券 |

细则如下：

- `GET /wallet`：按 `customer_id = sub` 幂等查建账户，调用 pay `POST /customers/{customer_id}/account`。
- `POST /orders`：必须带 `product_id`，服务端按商品目录取价并拒绝客户端 `amount`（400 `amount not allowed`）。
- `POST /orders` 的 `account_id` / `customer_id` 由服务端注入，`scope` 取商品目录。
- `POST /orders` 的 `order_id` 缺失时取 `Idempotency-Key` 或 `X-Idempotency-Key` 请求头，两者都无回 400。
- `POST /pay`：透传 qtcloud-pay `POST /pay`（body 含 `order_id` / `amount` / `subject` 等）。
- `GET /learn/quote`：`product_id` 或 `course+lesson` 从 qtcloud-pay 商品目录取价（`lesson:{course}:{lesson}`）。
- `POST /learn/consume`：登录学员按课程/课时消费，服务端按商品取价并注入账户/客户，忽略客户端金额；订单号缺省按 `sub+商品` 派生幂等。
- `POST /admin/wallet/coupons`：其余字段透传 pay `/accounts/{id}/coupons`。
- `POST /admin/wallet/vouchers`：未带 `batch_no` 时取 `Idempotency-Key`。

钱包与消费记录字段如下：

- 金额与载荷形状按 qtcloud-pay 当前契约透传（订单 `amount` 为结构化 `money.Money`：`{"amount": 整数分, "currency": "CNY"}`；渠道 `/pay` 的 `amount` 为元）。
- **消费记录契约**（透传 pay，Lite 钱包页按此渲染）：
  - `GET /wallet`：`{id, customer_id, balance: money.Money}`；
  - `GET /wallet/transactions`：返回 `{account_id, transactions}`。
  - 流水含 `id`、`account_id`、`type`、`amount`、`balance_after`、`order_id?`、`note?`、`created_at`。
  - `type` 取值 `recharge` / `consume` / `refund` / `issue` / `redeem`，Lite 分别展示为充值 / 消费 / 退款 / 发券 / 核销；
  - `GET /orders/{id}`：返回订单对象。
  - 订单字段：`id`、`customer_id`、`account_id`、`product_id?`、`scope?`、`amount`。
  - 状态字段：`status`、`settle_detail?`、`created_at`、`settled_at?`。
  - `amount` 为 `money.Money`，`status` 为 `created` / `settled`；订单归属不是当前登录人时回 404。
- 错误口径：pay 的 400 / 404 / 409 / 422 原样透传；pay 401 / 403 统一回 `502` `{"error":"pay authorization failed"}`。
- 其他上游故障回 `502` `{"error":"pay upstream unavailable"}`；网络不可达或未配置回 `503` `{"error":"pay unavailable"}`。
- 支付渠道异步通知回调（pay F3/T5）尚未接入，当前闭环依赖钱包记额度与余额/券结算。

## 健康检查

无需认证，用于探活与部署验收。

```http
GET /healthz
```

返回纯文本 `ok`。

## 当前未提供的能力

以下能力当前未接入，勿在客户端依赖：

- **播放器数据**（`GET /courses/{id}/player`、`GET /player-data`）：未提供；
- **学员专属作品视图（“我的作品”）**：未提供，当前只有公开只读作品集；
- **课程内容编辑**：未提供，qtclass provider 对课程内容只读，内容写入面归课程云。
