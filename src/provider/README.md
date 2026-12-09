# qtclass-provider

qtclass 的数据面，应用侧集成层：内容事实源在 OSS（桶 `qtclass-provider`，按云分组 `course/` `learn/` `crowd/`），provider 运行时读取后为 Studio / Lite / Site 统一下发。上游依赖只有 qtcloud-auth（身份），不依赖课程云 / 学习云；内容数据不进二进制。

## 运行

```bash
# 生产形态：内容从 OSS 读（桶名注入，凭证本地 OSS_ACCESS_KEY_ID/SECRET、FC 角色注入）
LISTEN_ADDR=:8080 \
QTCLASS_API_BASE_URL=https://api.quanttide.com \
QTCLASS_CONTENT_BUCKET=qtclass-provider \
go run ./cmd/server

# 开发 / e2e：本地目录直读，改文件立即生效（不重启不重建）
QTCLASS_CONTENT_DIR=../tests/fixtures/content go run ./cmd/server
```

两个内容源都没配则启动失败——内容读不到时线上只会白屏，不如起不来早暴露。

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
| `oss` | `QTCLASS_STORE_DRIVER=oss`、`QTCLASS_STORE_PATH=桶名`、`QTCLASS_OSS_ENDPOINT` | 生产：一条报名一个对象 `learn/enrollments/{班}/{sub}`（报名属学习侧，进 `learn/` 组），同人同班同键天然幂等；凭证本地用 `OSS_ACCESS_KEY_ID/SECRET`，FC 上由角色注入 `ALIBABA_CLOUD_*` |

读接口（`All` / `Counts` / `BySubject`）返回 error：存储失联时接口回 500，不把「读不到」伪装成「0 条报名」。

## 数据出处

**事实源：OSS 桶 `qtclass-provider`，按云分组**（对象键 = 本地目录相对路径，两侧同构）：

```
oss://qtclass-provider/
├── course/   courses.json · lite-courses.json · lessons.json · examples.json   课程与课件
├── learn/    cohorts.json · enrollments/{班}/{sub}                             班级与报名
├── crowd/    tasks.json                                                        众包任务
└── auth/     身份事实源在身份云，本仓无对象
```

provider 每次请求读（60 秒缓存，取失败时给上一份好的），读不到回 503、不给半份载荷；改内容 = 传 OSS，不改代码、不发版：

```bash
ossutil cp -r tests/fixtures/content/ oss://qtclass-provider/ --force   # 改完上传，最多 60 秒生效
```

仓内 `tests/fixtures/content/` 是**测试快照**（同样按 `course/ learn/ crowd/` 分组）：不进镜像、不被服务读取，只给 e2e（`QTCLASS_CONTENT_DIR`）与 lite 单测用；内容大改后从 OSS 拉一份刷新即可（六份文件与 OSS 同键同内容）。

六份文件与各自契约：

- `courses.json`：复制自 `src/studio/assets/course_list.json`（Studio 课程目录契约，播放器本地兜底同款）
- `lite-courses.json`：Lite 课程清单（五门在开课程，`name/slug/track/level/audience/summary/modules/online`）——与 `courses.json` 是**两套契约**：前者供 Studio 目录，后者供 Lite 页面
- `cohorts.json`：班级四条（AI编程／AI创意／AI办公／生产实习），带招生状态、限额、报名窗口与入口
- `examples.json`：课程主页示例（官方版，学员作品待署名口径）
- `lessons.json`：26 个课时（含 Phase 分组与五类内容块）
- `tasks.json`：实践页任务（试用／提案／贡献／反馈四类，带结构化详情）

## 路线

路线图见 `ROADMAP.md`。存储分组（OSS 按云 `course/ learn/ crowd/ auth/`）的意图与口径见 `docs/dev-guide/oss-grouping-2026-12-09.md`。任务书与任务实例分离、状态表即流程定义、自带存储（learner × criterion）是 v0.1 后续施工项；写入端点（意向、完成回写、任务领取）待存储落地后恢复。
