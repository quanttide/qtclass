# qtclass 与课程云、学习云的关联设计

2026-12-21 更新：qtclass **不再有任何侧车存储**（无自有 OSS 桶、无侧车 JSON、无内嵌内容）——课程 / 课时 / 示例归课程云，班级（含展示投影）与报名归学习云。qtclass 只经 API 聚合下发。2026-12-22 更新：众包任务面（`GET /tasks`、`/content` 的 `tasks` / `taskProgress` 与 qtcloud-crowd 上游）已随 Lite 实践页一起下线。2026-12-28 更新：学员作品进入 qtclass 稳定接口（provider v0.6.1）——`internal/learn` 集成学习云 `/portfolios`（beta.1；404 回退 `/artifacts`）、两级档案与内容流式代理，对外提供 `/portfolios`、`/learners/{l}/portfolios/{w}`、`.../content/{path...}` 三条只读路由；qtclass 不持作品数据、不接作品仓凭据、不缓存作品字节。

## 一、领域职责

采用三云分工，qtclass 作为应用集成层：

| 系统 | 核心实体 | 职责 |
|---|---|---|
| 课程云 | Course / Lesson / Scene / Criterion | 定义课程内容、展示投影与验收标准 |
| 学习云 | Class / Enrollment / Learner / Portfolio | 管理班级、报名、学习进度与学员作品（内容来自只读接入的作品仓） |
| 办公云 | Artifact | 管理文档、项目、代码等办公产物 |
| qtclass | 应用集成与聚合 | 组织招生、报名、课程展示及多云集成；**不自持内容** |

qtclass 与课程云是**聚合方与事实源**的关系，不是对等的上下游：qtclass provider 不自持内容、不直读课程云的桶，只经 API 取回后装配下发。内容归课程云，货架归 qtclass。

### 总体关系图

```mermaid
flowchart TD
    subgraph COURSE["课程云 qtcloud-course · 内容唯一事实源"]
        OSS1[("OSS 桶 qtcloud-course-provider")]
        ENT["Course · Lesson · Scene · Criterion（含 examples）"]
        PC["qtcloud-course provider · 读公开 / 写 RequireAdmin"]
        OSS1 --> ENT --> PC
    end

    subgraph LEARN["学习云 qtcloud-learn · 班级、报名、进度与学员作品事实源"]
        ART[("学员作品仓（Gitea）· 凭据仅学习云持有")]
        CLS["Class（含 signup / note / sections）· Enrollment · Learner · Portfolio"]
        PL["qtcloud-learn provider · 读公开 / 写 RequireAdmin"]
        ART --> CLS --> PL
    end

    subgraph QTCLASS["qtclass · 应用集成层，无自有存储"]
        PQ["qtclass provider · 聚合 + 门槛过滤"]
    end

    AUTH["qtcloud-auth · JWT 签发 / role 判定"]

    PC -- "GET /courses · /levels · /lessons · examples · 超时 5s · 缓存 60s" --> PQ
    PL -- "GET /classes · /enrollments · /portfolios · /learners · content · 超时/重试" --> PQ
    AUTH -- "GET /jwks（验签公钥）· GET /userinfo（资料与角色）" --> PQ

    PQ --> STUDIO["Studio · 生产与管理工作台"]
    PQ --> LITE["Lite · 学员站"]
    PQ --> SITE["Site · 展示站"]
    PQ --> OTHER["CLI · 跨服务调用方（经网关 /qtclass）"]
```

## 二、课程云：内容唯一事实源

课程内容实体（Course / Lesson / Scene / Criterion）唯一存储于课程云 OSS 桶 `qtcloud-course-provider`，由 qtcloud-course provider 经 API 提供。课程与课时的展示投影（含课程示例 `examples`）直接挂在课程云实体上。

qtclass provider 通过 `<API_BASE>/qtcloud-course` 读取，不直接访问课程云 OSS。

### 读链路

| qtclass 端点 | 课程云来源 | 学习云来源 |
|---|---|---|
| `GET /courses` | `/courses` + `/lessons`（含展示与编排字段） | — |
| `GET /content` | `/courses` + `/levels` + `/lessons`（含展示投影与 `examples`）+ `/lessons/{id}/scenes` + `/lessons/{id}/criteria` | `/classes` |
| `GET /cohorts` | — | `/classes`（原样下发） |
| `GET /portfolios` | — | `/portfolios`（beta.1；404 回退 `/artifacts`） |
| `GET /learners/{l}/portfolios/{w}` | — | 学习云两级档案 |
| `GET /learners/{l}/portfolios/{w}/content/{path...}` | — | 学习云 content / 作品仓 raw，流式透传 |

内容读取面二选一：生产走 `<API_BASE>/qtcloud-course` 的 HTTP，本地与 e2e 走 `QTCLASS_COURSE_DIR` 目录直读（缺省 `<ContentDir>/cloud`）。学习云始终走 `<API_BASE>/qtcloud-learn`（测试用 mock 上游）。qtclass 不保留任何上游副本。

### 容错与缓存

课程云请求超时 5 秒，成功缓存 60 秒；拉取失败时使用上一份成功结果（内存陈旧降级），从没成功过才回 503，不把上游失联伪装成内容不存在。

学习云读接口超时 5 秒、缓存 60 秒、失败陈旧降级（仅内存）。学员作品元数据优先读学习云 `/portfolios`，404 回退 `/artifacts`，60 秒缓存加陈旧降级；内容流式 `io.Copy` 透传，不缓冲整文件，透传 Content-Type / Cache-Control / ETag，强制 inline。

## 三、学习云：班级、报名、进度与学员作品

学习云管理班级、学员归属、报名、学习进度与学员作品，不再采用旧 Completion 记账模型。

> 规划依赖：Lite 学习功能改为“班级 → 作业 → 作品”组织。当前学习云契约只有班级与作品归属，没有作业实体；需先补班级作业清单与作品归属（`assignment`），qtclass provider 再做稳定集成。在契约补齐前不把全站作品在客户端按作业分组。

核心实体：

- `Class`：学习班级，含核心字段（`id` / `course` / `name` / `status` / `start` / `quota` / `window` / `apply` / 时间戳）与展示投影（`signup` / `note` / `sections`）。
- `Learner`：学员，通过 qtcloud-auth 的 `sub` 关联身份。
- `Portfolio`：学员作品，描述学员在学习过程中形成的作品及其班级归属、状态与学习语境；内容由学习云只读接入的作品仓提供，旧版本上游接口为 `/artifacts`。

学员作品属于学习领域，可关联办公领域的 `Artifact`（源代码、项目报告、演示文稿和视频等），但不拥有或复制 Artifact 实体。

学习云对外提供公开作品集 `GET /portfolios`（provider v0.1.1-beta.1，带 `learner_slug` / `learner_name`）、单件作品档案 `/learners/{learnerSlug}/portfolios/{workSlug}` 与内容端点 `/learners/{learnerSlug}/portfolios/{workSlug}/content/{path...}`。qtclass `internal/learn` 负责集成：优先 `/portfolios`，上游返回 404 时回退 `/artifacts`，并在 qtclass 侧吸收字段、域名与错误差异。

qtclass 对外只承诺自己的稳定接口；上游学习云契约演进在集成层消化，lite / studio / cli 与跨服务调用方继承同一 qtclass 契约。

## 四、qtclass：应用侧集成

qtclass provider 聚合课程云与学习云，服务 Lite / Studio / Site，并通过网关 `/qtclass/*` 向 CLI 与跨服务调用方提供稳定契约，保持客户端单依赖。**qtclass 不设任何自有存储或侧车**。学员作品经 `internal/learn` 集成并只读对外，不持作品数据、不接作品仓凭据、不缓存作品字节。

原应用侧 OSS 桶 `qtclass-provider`（`course/examples.json`、`learn/cohorts.json`）已停用清理：

- 示例 `examples` → 课程云 `Course.examples` 实体字段；
- 班级展示投影（`signup` / `note` / `sections`）→ 学习云 `Class` 实体字段。

### 数据归属

| 数据 | 归属 | 存放 | 谁写 |
|------|------|------|------|
| Course / Lesson / Scene / Criterion | 课程云 | OSS `qtcloud-course-provider` | 课程云写入面，`role=admin` |
| 课程展示与编排元数据（icon / badge / badgeClass / audience / modules / stages） | 课程云 | `Course` 实体（`courses.json`） | 课程云写入面，`role=admin` |
| 学年字典（`level` 取值与顺序；`Course.level` 存其 `key`） | 课程云 | `levels.json`（`GET /levels`） | 课程云写入面，`role=admin` |
| 课程示例（title / action / url / note） | 课程云 | `Course.examples`（`courses.json`） | 课程云写入面，`role=admin` |
| 课时展示投影（liteId / kicker / phase / lede / steps / tip / foot / type / duration） | 课程云 | `Lesson` 实体（`lessons.json`） | 课程云写入面，`role=admin` |
| 课时顺序（课程蓝图摊平 → `/lessons` 返回顺序 → `sortOrder`） | 课程云 | 课程蓝图 `Blueprint` | 课程云写入面（`PUT /courses/{id}/blueprint`），`role=admin` |
| 上架开关（`Course.online` / `Lesson.status`） | 课程云 | `courses.json` / `lessons.json` | 课程云写入面 |
| 班级核心字段与展示投影（signup / note / sections）、报名 | 学习云 | 学习云 Class / Enrollment | 学习云写入面（qtclass 透传管理员接口） |
| 课时进度与完成标记 | 学习云 | 学习云 Enrollment 进度 | 学习云写入面（qtclass 代理） |
| 学员作品（Portfolio） | 学习云（内容来自只读接入的作品仓） | 学习云 / 作品仓 | 学习云写入面；qtclass 只读集成、不接凭据、不缓存字节 |

课程与课时的展示投影直接挂在课程云实体上，不存在跨文件外键；课程 `stages[].lessonIds` 必须指向本课程的课时（由 qtclass 一致性守卫与课程云写入面共同约束）。

### 写链路

写入面是分开的，互不越界：

- **课程内容** → 课程云写入面（管理员权限）：外键校验、Criterion 标题唯一、ETag 条件写。
- **上架状态（`Course.online` / `Lesson.status`）** → 课程云写入面（管理员权限）。
- **课程/课时展示投影与示例** → 课程云写入面（管理员权限）；学年字典同样归课程云，被课程引用的字典项禁删禁停用。
- **课时顺序**：取课程蓝图摊平后的课时返回顺序，provider 原样下发为 `sortOrder`；调序改蓝图，`stages` 只是 Studio 阶段编排、不承担顺序。
- **课时进度** → 客户端带令牌经 qtclass 代写学习云（标记学完），qtclass 不落库。
- **班级状态与字段（含展示投影）** → 管理员经 qtclass 透传学习云写入；三态只进不退、逐级迁移由学习云守卫。
- **报名** → qtclass 代理学习云报名，落学习云 `Enrollment`（同班同人幂等）。

qtclass 对内容**只读不写**，也不存副本——破坏了就会出现两份事实源。

## 五、身份与关联

跨云关联不建立同步表或映射表：

- 身份：使用 qtcloud-auth 的 `sub`。
- 课程：使用课程 slug。
- 班级：使用学习云班级标识。
- 学员作品：由学习云管理，qtclass 以稳定 DTO（`learner_slug` / 作品 slug / `content_kind` 等）暴露，通过 ID 关联办公领域 Artifact。

班级、课程与作品之间的具体关联字段，以上游学习云契约为准，经 qtclass `internal/learn` 适配为稳定 DTO（`learner_slug` / 作品 slug / `content_kind` 等）对外。

## 六、上架门槛与一致性守卫

课程内容不等于课堂货架。上架开关与全部展示投影（含示例）都在课程云（`Course.online` / `Lesson.status` 与展示字段），qtclass 只按上架状态过滤并装配：

```mermaid
flowchart TD
    REQ["GET /content"] --> CLOUD["课程云 /courses + /lessons + /levels"]
    CLOUD --> G1{"Course.online = true"}
    G1 -- "未上架" --> DROP1["不进课堂"]
    G1 -- "上架" --> G2{"Lesson.status = published"}
    G2 -- "draft 等" --> DROP2["不下发，深链也取不到"]
    G2 -- "published" --> OUT["/content 载荷 · levels · courses · cohorts · lessons · examples"]
```

- **学员内容**：只下发课程云 `Course.online=true` 的课程与 `Lesson.status=published` 的课时，并连同学年字典；课程展示投影随课程云实体下发，无投影时使用缺省值；班级取学习云班级列表。
- **Studio 课程目录**：与学员面同一上架口径，只下发 `Course.online=true` 的课程；展示与编排字段直接取课程云实体，缺省由客户端兜底。未上架课程在 Studio 与学员站都不展示。

键约束不是靠约定，是有测试拦着的：

- qtclass `internal/content/consistency_test.go`：合成夹具里课程 `stages[].lessonIds` 必须落在本课程课时集内，课时 `courseId`、场景/验收引用与学习云导出 `learn/classes.json` 的 `course` 键必须在课程云键集内；学年字典 `key` 唯一，课程 `level`（非空时）必须在字典键集内。

## 七、边界

- qtclass 不直读课程云的 OSS 桶，只走 API；qtclass 也不再有自有桶或侧车文件（**禁止侧车**，见 `src/provider/AGENTS.md`）。
- qtcloud-course 不依赖 qtclass；上架状态、展示投影与学年字典由课程云持有，课堂与 Studio 都从这里读取。
- qtcloud-learn 持有班级核心字段与展示投影（`signup` / `note` / `sections`）、报名与学习进度；qtclass 原样透传。
- 学员作品事实源在学习云（内容由学习云只读接入作品仓）：qtclass provider 只做集成读取、稳定 DTO/错误映射、必要元数据缓存与陈旧降级、内容流式透传；不持作品数据、不接作品仓凭据、不缓存作品字节。
- 课程简介以课程云 `Course.description` 为准；课时正文以课程云 `LessonContent / Scene / Criterion` 为正本；课堂展示步骤随课程云 `Lesson.steps` 下发，空时回退为课件提示。
- 课程云的课程/课时教学层字段（`requirement` / `intent` / `blueprint`）归课程云，qtclass 不自持、当前也不消费；Studio 内容编辑按架构决议暂不落地。
- 本地目录模式只替换课程云导出，学习云仍走 `<API_BASE>/qtcloud-learn`（测试用 mock 上游）。

## 八、回归状态

- 课程内容回归课程云：已完成
- qtclass 通过 API 读取课程内容：已完成
- 课程展示侧车与货架过滤：已完成（侧车在 v0.4.5-alpha.1 移除，归课程云实体）
- 学习云班级、报名与学习进度接入：已完成
- 学员作品公开只读稳定接口（`/portfolios`、两级档案、content 流式代理）：已上线（provider v0.6.1）
- 课程示例与班级展示投影归云：本仓侧车已移除（示例读 `Course.examples`，班级展示读 `Class`）。

课程示例与班级展示投影的上游字段已由课程云 `provider/v0.2.5-alpha.3` 与学习云 `provider/v0.1.0-alpha.14` 提供。

学习云接入按新模型实施，不恢复旧 `Completion`、`criterion_id` 和 `POST /completions` 关联。

## 九、运行配置

- `QTCLASS_API_BASE_URL`：派生身份云、课程云与学习云上游基址。
- `QTCLASS_AUTH_JWKS_URL` / `QTCLASS_AUTH_PUBLIC_KEY`：本地 RS256 验签公钥来源；静态公钥优先于 JWKS，JWKS 缺省由 `QTCLASS_API_BASE_URL` 派生。
- `QTCLASS_CONTENT_DIR`：本地开发与端到端测试使用的课程云导出目录。
- `QTCLOUD_PAY_API_BASE`、`QTCLOUD_AUTH_CLIENT_ID` / `QTCLOUD_AUTH_CLIENT_SECRET`：支付代理配置。
- 未配置上述支付配置时，支付代理路由回 `503 {"error":"pay unavailable"}`。

## 十、架构原则

1. 课程云定义教学内容、展示投影、学年字典与标准。
2. 学习云管理班级、报名、学习进度与学员作品（内容来自只读接入的作品仓）。
3. 办公云管理作品载体 Artifact。
4. qtclass 负责应用集成、招生报名与展示，对外只暴露稳定契约，上游变化在适配层吸收；不自持数据、不设侧车。
5. 各领域拥有自己的事实源，通过稳定 ID 和 API 关联，不重复建设实体与映射表。

## 2026-12-31 应用层定性（用户批评原话）与本轮核对

### 1. 定性

- **是应用层服务**：编排用例、划事务边界、做 DTO 变换。
- **不是 BFF**：BFF 为单一前端裁数据；服务多端只是表象，投影是应用层 DTO 的常态产物，不是 BFF 的指纹。
- **不是领域层**：不持有领域模型。课程与课时在教学云，班级、报名、作业、作品在学习云，账号在身份云，订单在支付云。
- **已被推翻的四条**（不得再拿它们量这一层）：班级是聚合根；qtclass 该持有作业定义；策略层是它独有价值；它是 BFF。四条作废的原因同一个——拿领域层和 BFF 的尺子量一个应用层。

### 2. 「脏」的准确位置：不是建模错、不是越界，是应用层本职缺位

| 应有 | 现状 |
| :-- | :-- |
| 用例是一等公民 | 路由按资源排，「报名」散在 enrollments、支付下单、成员可见性三处，读不到完整流程 |
| 事务与补偿边界 | 报名成功但支付失败怎么办，代码里没有答案 |
| 编排在应用层 | portfolios→artifacts 回退、online/published 过滤，躺在 client 与装配层 |
| DTO 变换留理由 | studioCourse/litePayload 的每个决策（stages 缺失归「all」、课时不重排）都没有记录 |
| 权限集中判定 | token roles 与 /userinfo 两条路并存，行为取决于哪条先返回 |

**最贵的是第一条。没有用例边界，就没有事务边界，就没有补偿点。**

### 3. 流程层面的根因

qtclass 提需求 → 各云吸收并二次定义 → 回来组装。概念每穿一次云边界就被重新解释一次，有损且不可逆。`ContentVersion = 4` 是四层损耗的刻度。

「不知道 AI 怎么组装的」的工程含义是：决策从来没有被产生过，不是丢了。可检验的特征：只增不删、对称补齐、命名继承、投影增生、用版本号代替语义稳定、用防御性冗余掩盖建模不确定——每一步局部都说得通，合起来没有作者。

### 4. 站得住的判断

- `ContentVersion` 该正名为 payload/schema 版本：它是对前端的承诺，不是领域契约，两者兼容性要求不同。
- portfolios/artifacts 双路回退该删：学习云已有权威定义，兼容层存在即是在维护第二份作品概念。
- `Source` 接口读写混装该拆。
- 下一版透传作业时不得再长投影；这是最容易复刻今天这套东西的地方，应写成硬约束。
- 字段溯源表是最便宜的诊断工具：每个对外字段标出来源、变换、理由，做完就能看出哪些变换是有意的、哪些是顺手糊的。

### 5. 未决（不属工程自决）

- 跨资源的业务动作到底有几个？只有报名一个的话，显式用例层是过度设计。
- 应用层是否被有意做薄？若业务规则几乎都在学习云，它薄是事实而非缺陷，价值在鉴权和聚合。
- 跨云事务（报名 + 支付）归属谁，目前无人认领。

### 6. 下一步的方法与本轮核对结果

方法（用户原话）：挑「报名」，把从入口到落库的完整步骤写出来，逐条去代码里找位置；找不到的那几步，就是这个应用层缺的编排。全都找得到只是散着，那是组织问题——修法不同：前者要补用例，后者只需重排。

本轮核对（证据见 2026-12-31 审计）：`POST /enroll` 是唯一的报名写入口；链路四跳都在（路由 → 鉴权中间件 → `CloudEnrollmentHandler.Enroll` → `learn.Client.Enroll` → 上游写），但没有任何用例函数把它们当作一件事来管；支付与报名在代码里互不调用；成员可见性写入口在 provider 中不存在。据此这一条落在「全都找得到、只是散着」这一档——修法是重排与把流程写成一处可读的表达，不是新建用例框架；但用例边界仍然缺，所以事务与补偿无从谈起。

### 7. 规划与上述判断的对应（含取舍）

- 直接对应「站得住的判断」：零新增投影硬约束（alpha.1）、字段溯源表（alpha.2）、`ContentVersion` 正名与 `Source` 拆读写（alpha.2 / alpha.3）、删 404 兼容回退压到 v0.7.0。
- 批次顺序是交付取舍：alpha.1 先发业务面是因为学习云数据是外部阻塞，不是把「用例」降级。用例与补偿仍属未决（见 5），在产品确认跨资源动作数量与归属前不新建框架，只把报名落位成一份可读的流程记录。
- 本节不把「应用层被有意做薄」「跨资源动作只有报名一个」写成已定事实。

本节只记定性、判断与理由；正式版范围与预发布批次以 [`../../src/provider/ROADMAP.md`](../../src/provider/ROADMAP.md) 与 [`../../src/provider/TODO.md`](../../src/provider/TODO.md) 为准。
