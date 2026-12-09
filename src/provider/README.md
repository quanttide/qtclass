# qtclass-provider

qtclass 的数据面，应用侧集成层：内容数据仓内自持，为 Studio / Lite / Site 提供统一数据通道。上游依赖只有 qtcloud-auth（身份），不依赖课程云 / 学习云。

## 运行

```bash
LISTEN_ADDR=:8080 \
QTCLASS_API_BASE_URL=https://api.quanttide.com \
go run ./cmd/server
```

## 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/courses` | 课程目录契约（`{"courses":[...]}`，与 `src/studio/assets/course_list.json` 同源） |
| GET | `/cohorts` | 班级载荷（招生状态、限额、报名窗口与入口） |
| GET | `/content` | **Lite 内容载荷**：课程、班级、示例、课时、任务一次下发，带 `version`（Lite 按它判断能否渲染） |
| GET | `/me` | 身份转发：携带 Bearer token 转发 qtcloud-auth `/userinfo`，无凭据 401 |
| GET | `/healthz` | 健康检查 |

## 存储

报名记录是唯一写入面，由 `internal/store` 承载，驱动可换（`Config{Driver, Path}` 对齐 qtdata 惯例）：

| 驱动 | 环境变量 | 说明 |
|------|----------|------|
| `file`（默认） | `QTCLASS_STORE_PATH=文件路径` | 本地 JSON 文件；开发与测试用，生产不用（容器 /tmp 随实例回收即失） |
| `oss` | `QTCLASS_STORE_DRIVER=oss`、`QTCLASS_STORE_PATH=桶名`、`QTCLASS_OSS_ENDPOINT` | 生产：一条报名一个对象 `enrollments/{班}/{sub}`，同人同班同键天然幂等；凭证本地用 `OSS_ACCESS_KEY_ID/SECRET`，FC 上由角色注入 `ALIBABA_CLOUD_*` |

读接口（`All` / `Counts` / `BySubject`）返回 error：存储失联时接口回 500，不把「读不到」伪装成「0 条报名」。

## 数据出处

仓内数据是缓存不是事实源：带出处、可重建，回灌以云为准。

- `internal/content/data/courses.json`：复制自 `src/studio/assets/course_list.json`（Studio 课程目录契约，播放器本地兜底同款）
- `internal/content/data/lite-courses.json`：Lite 课程清单（五门在开课程，`name/slug/track/level/audience/summary/modules/online`）——与 `courses.json` 是**两套契约**：前者供 Studio 目录，后者供 Lite 页面
- `internal/content/data/cohorts.json`：班级四条（AI编程／AI创意／AI办公／生产实习），带招生状态、限额、报名窗口与入口
- `internal/content/data/examples.json`：课程主页示例（官方版，学员作品待署名口径）
- `internal/content/data/lessons.json`：26 个课时（含 Phase 分组与五类内容块）
- `internal/content/data/tasks.json`：实践页任务（试用／提案／贡献／反馈四类，带结构化详情）

导出方式（TS 载荷 → JSON，一次性，不入仓）：`node --experimental-strip-types` 导入 `src/lite` 的各载荷模块后写 JSON；Lite 侧自 v0.5.3 起不再持有这些文件。

## 路线

路线图见 `ROADMAP.md`。任务书与任务实例分离、状态表即流程定义、自带存储（learner × criterion）是 v0.1 后续施工项；写入端点（意向、完成回写、任务领取）待存储落地后恢复。
