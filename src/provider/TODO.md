# TODO — qtclass-provider

可直接动手的细节，包内改动，有类型检查、测试或视觉验证兜底。需与人对齐的事项见 [ROADMAP.md](ROADMAP.md)。

## 学年模型预发布（0.6.0 线）

预发布计划；正式发布范围与验收见 ROADMAP「学年模型（正式发布计划）」。上游是课程云 `provider/v0.3.0`：2026-12-23 已正式发布（`Course.level` 改学年、`difficulty` 下线、学年字典 `GET /levels` 已上线，初始 `大一 → 大二 → 大三 → 大四 → 研一 → 研二`；跳过 rc）。课堂（provider + lite）在同一发布窗口切换 `/content` v4。

### 0.6.0-alpha.1 — 契约与投影（可开工）

上游 `/levels` 已上线（2026-12-23），可直接读取真实响应核对字段形状；单测与 e2e 仍用夹具。

- [x] `internal/content/cloud.go`：删 `cloudCourse.Difficulty`；`Level` 按学年字符串读取
- [x] 学年字典读取：从课程云取学年字典（`key` / `label?` / `sortOrder`，接口随课程云 `v0.3.0` 契约），`/content` 下发 `levels`；字典结构缺失或畸形按契约错误处理
- [x] `internal/content/content.go`：`liteCoursePayload` 删 `Track`，`Level` 取 `c.Level`（学年）；`/content` 升 `version: 4` 并新增 `levels` 段；不再读 `Difficulty`
- [x] 引用规则：课程 `level` 只做引用校验，字典外学年不判整份载荷非法（允许降级）
- [x] 夹具与单测：`tests/fixtures/sample-content/cloud/courses.json` 换学年 + 学年字典；`internal/content/source_test.go` 与投影单测覆盖 v4 形状（单一 `level`、`levels`、无 `track`/`difficulty`）
- [x] 文档：`docs/api-references/provider.md` 的 `/content` v4 字段与示例；`docs/dev-guide/provider.md` 数据归属；`provider/docs/dev-guide/course-model-unification-2026-12-15.md` 的「level 撞名」裁决改写为「`level` = 学年」

### 0.6.0-beta.1 — 联调

- [x] `go test ./...` 全过；投影快照与 v4 契约对齐
- [x] provider-lite e2e：`./tests/provider-lite-e2e.sh`（夹具换 v4 载荷）全绿（顺手修正 e2e 构建变量名：`VITE_QTCLASS_API_BASE_URL` → `QTCLASS_API_BASE_URL`）
- [x] 回归确认：`GET /courses`（Studio 投影）不受影响（`badge` / `badgeClass` 仍直读课程云）

### 0.6.0 正式发布（跳过 rc）— 与 lite 同窗

用户定版 `0.6.0` / `0.7.0`，跳过预发布（2026-12-23）。

- [x] 同一窗口发布 provider `0.6.0` 与 lite `0.7.0` 正式版
- [x] 回读线上 `/content`：`version: 4`、`levels` 按 `sortOrder`（大一…研二）、课程 `level` 为学年（高级微观/宏观/计量 = 研一）、无 `track`/`difficulty`
- [x] 回读 Lite 课程页：分组标题 大一 / 大二 / 大三 / 大四 / 研一，页面正常渲染

### 暂不做

- 不为旧 `/content` v3 保留兼容：旧 lite 的内容闸门版本与 `track` 枚举均 fail-closed，两端必须同窗切换
