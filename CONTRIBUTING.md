# 维护指南 — qtclass

面向在本仓改代码、发版本的人（含 AI）。项目介绍见 [README.md](./README.md)，组件路线图见 provider plan（`GET /repos/qtclass/scopes/<scope>/plans`）。

## 目录

| 路径 | 内容 |
|------|------|
| `src/site/` | 课堂 Site（对外介绍站） |
| `src/lite/` | 课堂 Lite（学员端，微信式外壳） |
| `src/studio/` | 课堂 Studio（导师/管理端，Flutter） |
| `src/provider/` | 内容与身份门面（Go，FC 部署） |
| `docs/` | 文档站源（介绍、用户指南、开发者指南、API 参考） |
| `manifests/terraform/` | 网关后端的 FC 与镜像配置 |
| `tests/` | 集成验证脚本 |

**内容数据的归属**：课程、课时与示例（含展示与编排投影）归课程云 `qtcloud-course`；班级（含 `signup` / `note` / `sections` 展示投影）与报名归学习云 `qtcloud-learn`；众包任务定义归 `qtcloud-crowd`（**已下线**：qtclass-provider 不再聚合众包任务，`GET /tasks` 已移除，对应 Lite 实践页一并下线）。**qtclass 不设侧车、不自持内容存储**（无自有 OSS 桶、无侧车 JSON、无 `go:embed`）——任何上游数据都从所属云经 API 聚合、下发。`src/lite/` 只留壳——页面、路由、样式、文案；不在 lite 里新增课程内容数据文件。改内容 = 改所属云的写入面（课程云 / 学习云），不改代码、不发版。

## 文档

文档站源在 `docs/`，由 `docs/*` tag 触发构建部署。文档按读者和变化频率分为四个区，同一事实只在一个区写：

| 分区 | 读者 | 只写 | 不写 | 更新触发 |
| :-- | :-- | :-- | :-- | :-- |
| `docs/intro/` | 第一次接触课堂的人 | 稳定的产品定位、角色、核心概念与职责边界 | 入口、页面、按钮、字段、当前功能清单、实现细节 | 定位或核心概念变化 |
| `docs/user-guide/` | 当前版本的学员 | 按当前界面完成任务的步骤与可见状态 | 架构、数据归属、接口字段、历史决议 | 界面或流程发布 |
| `docs/dev-guide/` | 开发者与维护者 | 各端分工、仓库结构、与课程云/学习云的关联口径（职责、数据归属、上架口径、边界）与本地验证 | 用户操作步骤、接口字段表、页面线框、设计决议与工程判断 | 端位或关联口径变化 |
| `docs/api-references/` | 接口调用方与页面实现者 | Provider 契约（路径、认证、参数、响应、错误码）与页面参考（路由、线框、状态规则、边界） | 产品定位、架构论证、历史决议、实现路径 | 接口或页面契约发布 |

- 介绍只写不会随平台迭代变化的定义；会随版本变化的流程、页面名和功能细节都不进介绍。
- 同一事实只写一处：操作步骤放用户指南，与所属云的关联口径放开发者指南，字段/错误码/线框放 API 参考。
- 工程认识不进文档站：领域模型、数据归属与原因、设计决议、判断与未决由软件工程档案承载，文档站只写读者要读与要照做的内容。
- 文档改动记入 `docs/CHANGELOG.md` 的 `[Unreleased]`；`docs/` 发版以 `docs/CHANGELOG.md` 定版 + `docs/vX.Y.Z` tag + GitHub Release 为准，版本号由用户定。
- `docs/ROADMAP.md` 与 `docs/TODO.md` 是 scope 规划文件，不进 `docs/myst.yml` 站点目录。
- 修改正式页后运行 `qtcloud-docs docs format <file>`，确认格式无越界。

## 测试

三档，改动落在哪一档就跑到哪一档：

1. **单元/组件测试**：`cd src/lite && npm test`（vitest + Testing Library）、`cd src/studio && flutter test`、`cd src/provider && go test ./...`。
   **测试不用真实数据**：夹具一律用合成数据（`tests/fixtures/sample-content/` 或测试内联），字段形状照内容契约，不拿线上数据、真实站点或真实链接当夹具。lite 端验的是「provider 载荷形状 → lite 渲染」整条链路。
2. **集成验证**：`python3 -m pytest`（端到端场景 `tests/test_*.py`；`-m "not browser"` 跳过浏览器场景）。
   端到端场景覆盖：真身份云 → 网关 → provider → lite；内容场景校验五个内容接口（`/levels` `/courses` `/classes` `/examples` `/lessons`）、`/content` 已下线 404 与跨域预检。
   **断言取内容接口实际返回值**，不写死条数；e2e 内容源用 `tests/fixtures/sample-content/`。改 provider 端点或 lite 取数时必跑。

## 提交与发布

- 发布只走 Actions → Release 工作流（`workflow_dispatch` 选 `scope` + `stage`），不得手打 tag 或手工本地 `git tag`；阶段凭据（alpha → beta → rc → release）由流水线校验后签发，标签只能由 Release 工作流创建。发布工作流用发布 App 令牌建 tag/Release（需要仓库 variable `QT_RELEASE_APP_ID`、secret `QT_RELEASE_APP_PRIVATE_KEY`；App 需 `contents: write` 并安装在本仓）。
- 提交信息用 Conventional Commits：`feat(provider): …`、`fix(lite): …`、`docs: …`。
- 版本记录在各组件 CHANGELOG（`src/site/`、`src/lite/`、`src/studio/`、`src/provider/`）与 `docs/CHANGELOG.md`，根 `CHANGELOG.md` 只在跨组件变更时记一笔。
- 发版三处同笔：`package.json`（或 Go 侧对应文件）+ 组件 CHANGELOG 定版 + tag；lite 用 `lite/vX.Y.Z`，provider 用 `provider/vX.Y.Z`。版本号由用户定。
- 每个 tag 必须建 GitHub Release（标题 = tag 名，正文取该版本 CHANGELOG 段；预发布勾 Pre-release）。只有 tag 没有 Release 算没发完。
- lite 的 CHANGELOG 历史上出现过重复的 `## [Unreleased]` 锚点，定版时锚定文件开头的 `# CHANGELOG\n\n## [Unreleased]`。
- lite 部署注入的环境变量（一律不带 `VITE_` 前缀，由 `vite.config.ts` 的 `injectEnv` 映射进产物）：`QTCLOUD_AUTH_BASE_URL`、`QTCLASS_API_BASE_URL`（缺它线上壳找不到内容源）、`QTCLOUD_LEARN_API_BASE_URL`（缺省取内容基址同域名下的 `/qtcloud-learn`）、`QTCLOUD_OPERATION_API_BASE_URL`（意见反馈网关，缺省生产）、`QTCLOUD_SUPPORT_API_BASE_URL`（常见问题读支持域公开读口，缺省生产支持域网关）。
- 网关路由手工配并记录：`api.quanttide.com` 的路由由 `categories/quanttide-platform/scripts/api-gateway/deploy.sh` 维护，新增 provider 端点后要补一行并重跑该脚本。
