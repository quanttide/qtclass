# qtclass 状态报告

> 更新日期：2026-12-24
> 仓库：quanttide/qtclass
> 最新 commit：见 `git log`
> 版本记录：`src/studio/CHANGELOG.md`、`src/lite/CHANGELOG.md`、`src/site/CHANGELOG.md`、`src/provider/CHANGELOG.md`

## Scope 状态

| Scope | 最新版本 | 状态 |
|------|---------|------|
| Studio (`src/studio`) | v0.3.2-alpha.2 | 已发布（预发布版） |
| Lite (`src/lite`) | v0.7.2 | 已发布（正式版） |
| Site (`src/site`) | v0.2.1 | 已发布（正式版） |
| Provider (`src/provider`) | v0.6.0 | 已发布（正式版）；`/content` v4 |
| CLI | — | 无（`content validate` 已同步 `/content` v4） |

## 最近发布（2026-12-24）

- Lite `v0.7.2`（patch）：加载内容时保留页面外壳——`ContentGate` 从包住整个 `.liteApp` 收窄到只包 `<main>` 路由内容，顶栏 AppBar 与底部 TabBar 随首屏渲染，骨架 / 失败重试只占内容区；顶栏「返回」在内容未装载时用 `hasContent()` 守卫（深链直达课时不再因 `currentContent()` 抛错）
- 验收：`npm run lint`、`npm test`（120 通过）、`npm run build`、`./tests/provider-lite-e2e.sh`（12/12）全绿
- Lite `v0.7.1`（patch）：学员端新增「常见问题」只读页——「我的」页入口 `/mine/faqs`（压入页，未登录可见），直连支持域公开读口 `GET /qtcloud-support/faqs`，只展示问题、答案与适用条件，不露 `basis` / `sources` / `confidence`；空列表指去意见反馈，失败可重试；构建注入 `QTCLOUD_SUPPORT_API_BASE_URL`（缺省生产）
- 验收：`npm run lint`、`npm test`（119 通过）、`npm run build`、`./tests/provider-lite-e2e.sh`（12/12）全绿

### 2026-12-23 发布

- Provider `v0.6.0`：`/content` 升 v4——课程单一 `level`（学年）+ `levels` 学年字典（课程云 `GET /levels`，按 `sortOrder` 升序），`track` / `difficulty` 退场；字典缺失/畸形按契约报错，字典外学年允许透传
- Lite `v0.7.0`：内容闸门 v4、按 `levels.sortOrder` 分组、标题 `label ?? key`、未知学年归尾降级；课程主页只显示学年，课程卡去掉旧级别标签；解耦 `quanttide-course` 的 `Level` / `LEVELS`
- CLI：`content validate` 同步版本 4 与五类集合（`levels` 新增，已下线的 `tasks` / `taskProgress` 残留清除）
- 验收：`go test ./...`、`npm test`、`npm run build`、`./tests/provider-lite-e2e.sh` 全绿；用户定版 `provider/v0.6.0` 与 `lite/v0.7.0` 同窗正式发布（跳过 rc）
- 上线回读（2026-12-23）：线上 `/content` 为 `version: 4`，`levels` 六项（大一…研二），`高级微观/宏观/计量` 的 `level` 为研一；Lite 课程页分组 大一 / 大二 / 大三 / 大四 / 研一，无加载错误

### Studio

Flutter 课堂管理 + 互动播放器。数据经 provider（`QTCLASS_API_BASE_URL`）拉取，身份经 qtcloud-auth 登录（`QTCLASS_AUTH_API_URL`，Bearer token）；部署 `studio.class.quanttide.com`。v0.3.2-alpha.2 起下线工作台「实践」栏目（原依赖 provider `GET /tasks`，已随众包任务面移除）。

### Lite

学员面（React + Vite），匿名读课程与课节、登录后报名与学习；v0.6.2-beta.2 起报名入口收敛为学习云报名（下线外部 `signup` 展示），「实践」页与任务面已下线；v0.7.0 起内容契约 `/content` v4，课程页按学年字典（大一…研二）分组、未知学年归尾；v0.7.1 起「我的」页新增「常见问题」只读入口（读支持域已上架问答）；v0.7.2 起内容加载期间保留顶栏与底部导航，骨架只占内容区；v0.6.2-rc.2 起管理员账号的学习页只显本人报名（不再把学习云全员名单当我的班）；部署 `lite.class.quanttide.com`。

### Site

课程展示站（React + Vite）；v0.2.1 起邮箱入口全部下线，报名指向学习云；部署 `class.quanttide.com`。

### Provider

数据面（Go，FC 部署）：聚合课程云 `qtcloud-course`（课程 / 课时 / 示例）与学习云 `qtcloud-learn`（班级含展示投影与报名），身份转发 `qtcloud-auth`；无自有存储（无侧车），众包任务面已下线；上线 `api.quanttide.com/qtclass`。上游两云已转正式版（课程云 `provider/v0.3.0`、学习云 `provider/v0.1.0`）；本服务 `v0.6.0` 起 `/content` 升 v4（学年模型，读课程云 `/levels` 学年字典）。
