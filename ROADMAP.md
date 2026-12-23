# ROADMAP — qtclass

课堂应用仓。各 scope 的版本计划在本仓内维护，本文件只做跨 scope 索引与跨端主线，不重复 scope 细节；各 scope 的预发布清单在各自的 `TODO.md`。当前版本与状态见 [STATUS.md](STATUS.md)，版本记录见 [CHANGELOG.md](CHANGELOG.md)。

## Scope 索引

| Scope | 目录 | 规划 | 待办 / 预发布 | 当前版本 |
|:------|:-----|:-----|:-------------|:---------|
| Provider | `src/provider` | [ROADMAP](src/provider/ROADMAP.md) | [TODO](src/provider/TODO.md) | `provider/v0.5.0` 正式版（契约冻结）；`0.6.0` 规划中 |
| Lite | `src/lite` | [ROADMAP](src/lite/ROADMAP.md) | [TODO](src/lite/TODO.md) | `lite/v0.6.4`；学年模型规划中 |
| Site | `src/site` | [ROADMAP](src/site/ROADMAP.md) | [TODO](src/site/TODO.md) | `site/v0.2.1` |
| Studio | `src/studio` | [ROADMAP](src/studio/ROADMAP.md) | [TODO](src/studio/TODO.md) | `studio/v0.3.2-alpha.2` |
| CLI | `src/cli` | [ROADMAP](src/cli/ROADMAP.md) | — | 无 |

## 跨 scope 主线：学年模型（内容契约 v4）

上游课程云 `provider/v0.3.0` 把 `Course.level` 从段位（通识/学科/领域/职业）改为学年、删除 `difficulty`，学年取值与顺序改由课程云后台可维护的字典承担（初始 `大一 → 大二 → 大三 → 大四 → 研一 → 研二`；`高级微观` / `高级宏观` / `高级计量` 同批上架，`level: 研一`）。课堂侧 provider 与 lite 同窗切换 `/content` v4：

- Provider：正式发布计划见 [ROADMAP](src/provider/ROADMAP.md) 的「[0.6.0] — 学年模型（正式发布计划）」；预发布（alpha / beta / rc）清单见 [TODO](src/provider/TODO.md)
- Lite：正式发布计划见 [ROADMAP](src/lite/ROADMAP.md) 的「学年模型（内容契约 v4，正式发布计划）」；预发布清单见 [TODO](src/lite/TODO.md)
- 切换约束：课程云 `provider/v0.3.0-rc` 预发布上线后，provider 与 lite 同窗切 `/content` v4；旧课堂对 `/content` 版本与 `track` 枚举均 fail-closed，不能单端切换
- SDK：等课程云与课堂稳定后再重写 `quanttide-course-toolkit`（`typescript/v0.2.0`、`packages/go/v0.2.0`）
