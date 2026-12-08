# CHANGELOG

## [0.1.0-beta.2] - 2026-12-08

### Added

- **`GET /content` 内容载荷**：课程、班级、示例、课时、任务一次下发，带 `version`（当前 1）；Lite 只留壳，五类数据全部由本服务提供
- 数据文件进仓：`lite-courses.json`、`examples.json`、`lessons.json`、`tasks.json`（`cohorts.json` 复用），各自成文件便于逐条改
- **跨域支持**：回显 Origin、允许 Authorization 头、OPTIONS 预检 204——浏览器 Web 客户端（课堂 Lite）直连的前提

## [0.1.0-beta.1] - 2026-12-08

### Changed

- **重写为仓内自持内容服务**：上游依赖收敛为 qtcloud-auth（唯一允许的上游），不再依赖课程云 / 学习云
- 内容数据文件进仓（`internal/content/data/`）：`courses.json` 与 studio 课程目录同源（契约逐字节兼容，Studio 无感），`cohorts.json` 自 lite 班级载荷导出
- `GET /courses`、`GET /cohorts` 原样下发仓内数据；新增 `GET /me`（Bearer 转发 qtcloud-auth `/userinfo`）；`GET /healthz` 保留

### Removed

- 课程云聚合与播放器端点（`/player-data`、`/courses/{id}/player`）：Studio 走本地资产兜底
- 学习云代理与完成回写（`/schedules|tasks|completions|learners`、`POST /progress`、`POST /proposals`）：本来就上游已断
- course-toolkit 领域模型依赖：构建不再拉外部 Go module

# CHANGELOG

## [0.1.0-alpha.5] - 2026-08-27

### Changed

- 内容实体复用 course-toolkit（packages/go alpha.3）：type alias 替代 upstream 重复定义；课程域 URL 改引 Route* 常量与路径构造函数
- Dockerfile 构建首次引入外部 Go module（toolkit 公开仓库拉取）

## [0.1.0-alpha.4] - 2026-08-28

### Fixed

- 部署管线：qtclass-studio 桶为历史手动创建、不在 terraform 状态——追加 import 块纳管，消除 apply 时「桶名已被占用」冲突

## [0.1.0-alpha.3] - 2026-08-28

### Changed

- 客户端单依赖契约落地：学习云调用改经本服务代理（`POST /progress`、`POST /proposals`），Studio 环境变量收敛为 `QTCLASS_API_BASE_URL`；上游派生 `/qtcloud-course` 与 `/qtcloud-learn`
- **修复**：部署管线 studio.tf 的 `block_public_access` 参数不被 alicloud provider 支持——validate 挂起的根因

## [0.1.0-alpha.2] - 2026-08-28

### Added

- FC 部署管道：deploy-provider 工作流（质量门禁前置 → ACR 镜像构建 → Terraform Apply）+ manifests/terraform 统一基础设施栈新增 FC 资源（函数、HTTP 触发器、上游基址注入）——与 site/studio 静态托管同栈管理
- 移除独立 test-provider.yml——质量门禁并入部署工作流作为前置 job

## [0.1.0-alpha.1] - 2026-08-28

### Added

- 服务骨架：Go 标准库 + `/healthz`，FC 部署管道待配
- 播放器数据组装：聚合课程云 Course/Lesson/Scene/Criterion 四资源，输出 Studio 契约（segments 按 ID 数值排序串联、末段 finish、pathSteps 定位课时入口片段；随路径下发 criteria 关联组）
- 课程目录契约：`GET /courses` 输出 Studio course_service 形态
- 完成回写代理：`POST /completions` 透传认证至学习云；criterion_id 白名单校验 + learner × criterion 幂等（已有记录 PUT 翻状态）
- 质量门禁 CI（vet + 全量测试）
