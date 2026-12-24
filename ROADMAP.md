# ROADMAP — qtclass

课堂应用仓。各 scope 的版本计划在本仓内维护，本文件只做跨 scope 索引与跨端主线，不重复 scope 细节；各 scope 的预发布清单在各自的 `TODO.md`。当前版本与状态见 [STATUS.md](STATUS.md)，版本记录见 [CHANGELOG.md](CHANGELOG.md)。

## Scope 索引

| Scope | 目录 | 规划 | 待办 / 预发布 | 当前版本 |
|:------|:-----|:-----|:-------------|:---------|
| Provider | `src/provider` | [ROADMAP](src/provider/ROADMAP.md) | [TODO](src/provider/TODO.md) | `provider/v0.6.0` 已发布（2026-12-23） |
| Lite | `src/lite` | [ROADMAP](src/lite/ROADMAP.md) | [TODO](src/lite/TODO.md) | `lite/v0.7.1` 已发布（2026-12-24） |
| Site | `src/site` | [ROADMAP](src/site/ROADMAP.md) | [TODO](src/site/TODO.md) | `site/v0.2.1` |
| Studio | `src/studio` | [ROADMAP](src/studio/ROADMAP.md) | [TODO](src/studio/TODO.md) | `studio/v0.3.2-alpha.2` |
| CLI | `src/cli` | [ROADMAP](src/cli/ROADMAP.md) | — | 无 |

## 跨 scope 主线：学年模型（内容契约 v4）

上游课程云 `provider/v0.3.0` 已于 2026-12-23 正式发布（跳过 rc）：`Course.level` 从段位（通识/学科/领域/职业）改为学年、`difficulty` 下线、学年字典 `GET /levels` 已上线（初始 `大一 → 大二 → 大三 → 大四 → 研一 → 研二`；`高级微观` / `高级宏观` / `高级计量` 同批上架，`level: 研一`）；课程云 `lite/v0.2.0`、`studio/v0.2.0`、`cli/v0.3.0` 已同步学年模型。课堂侧 provider 与 lite 同窗切换 `/content` v4（不设 v3 兼容期）：

- Provider：`0.6.0`（`/content` v4：课程单一 `level` = 学年 + `levels` 学年字典，去 `track` / `difficulty`）；正式计划见 [ROADMAP](src/provider/ROADMAP.md)，预发布清单见 [TODO](src/provider/TODO.md)
- Lite：`0.7.0`（内容闸门 v4、按 `levels.sortOrder` 分组、标题 `label ?? key`、未知学年归尾）；正式计划见 [ROADMAP](src/lite/ROADMAP.md)，预发布清单见 [TODO](src/lite/TODO.md)
- 切换约束：两端同窗切换（旧 lite 对 `/content` 版本与 `track` 枚举 fail-closed），不能单端推进
- 执行顺序：① provider `0.6.0-alpha.1` 契约与投影（上游 `/levels` 已可用，可开工）→ ② lite `0.7.0-alpha.1` 模型、校验、渲染 → ③ `beta.1` 联调（`go test ./...`、`npm test`、`./tests/provider-lite-e2e.sh`）→ ④ `rc.1` 同窗预发布与线上回读 → ⑤ 用户定版 `0.6.0` / `0.7.0`
- 进度（2026-12-23）：provider 与 lite 的 `/content` v4 实现与联调全绿，已由用户定版同窗正式发布 `provider/v0.6.0` / `lite/v0.7.0`（跳过 rc）；线上回读通过（`/content` version 4、`levels` 六项、`高级微观/宏观/计量` level 研一；Lite 分组 大一…研一）；qtclass-cli `content validate` 同步 v4（五类集合含 `levels`，去掉已下线的 `tasks` / `taskProgress` 残留）；SDK 重写待课堂稳定后启动
- SDK：等课程云与课堂稳定后再重写 `quanttide-course-toolkit`（`typescript/v0.2.0`、`packages/go/v0.2.0`）
