# TODO — qtclass-lite

可直接动手的细节，包内改动，有类型检查、测试或视觉验证兜底。需与人对齐的事项见 [ROADMAP.md](ROADMAP.md)。

## 学年模型预发布（0.7.0 线）

预发布计划；正式发布范围与验收见 ROADMAP「学年模型（内容契约 v4，正式发布计划）」。上游课程云 `provider/v0.3.0` 已于 2026-12-23 正式发布（`/levels` 学年字典已上线）；provider `0.6.0` 的 `/content` v4 实现已落地（课程单一 `level` = 学年、`levels` 学年字典、无 `track`/`difficulty`），与 lite 同窗切换。

### 0.7.0-alpha.1 — 模型、校验、渲染（可开工）

先按 `/content` v4 契约与夹具实现，待 provider `0.6.0-alpha.1` 产出后对齐联调。

- [x] 解耦 SDK：删除对 `quanttide-course` 的 `Level` / `LEVELS` 依赖（`models` 内类型收回本仓，`CourseId` / `CourseKey` 先留本仓）；`react-quanttide-course` 组件依赖的处置另定
- [x] `models/course.ts`：删 `Difficulty` 与 `track`，`level: string`（学年 key）；字段注释改为学年
- [x] `models/content.ts`：`Content.version` 支持 4；新增 `levels` 学年字典（`key` / `label?` / `sortOrder`）
- [x] `services/contentValidation.ts`：删 `LEVELS` / `DIFFICULTIES` 枚举校验；校验 `levels` 字典结构（唯一 key、有序字段）与 `course.level` 为字符串（空值表示未指定学年）；未知学年 key 不判整份载荷非法（归尾降级）
- [x] `pages/Classroom.tsx`：删 `stageOf` / `tracksOf` 与 `LEVELS` import；按 `levels.sortOrder` 分组，标题用 `label ?? key`；组内保持 `/content` 顺序
- [x] `pages/CourseDetail.tsx`：`{course.track} · {course.level}` 改为只显示学年（字典 `label`）
- [x] 课程卡：去掉难度标签（`renderCard` 的 `<span>{course.level}</span>`）
- [x] 夹具：`src/lite/src/test/fixtures/lite-courses.json`、`tests/fixtures/sample-content/cloud/courses.json` 换学年 + 学年字典；补未知学年排尾用例
- [x] 单测：`Classroom.test.tsx`（按字典序分组、标题取 label、未知归尾）、`LessonDetail.test.tsx` 的标题断言、内容校验单测同步

### 0.7.0-beta.1 — 组件链路

- [x] 对齐 provider `/content` v4 形状，`npm test`、`npm run build` 全过
- [x] `./tests/provider-lite-e2e.sh` 全绿（provider + lite 同栈）
- [x] 术语清理：`track` / 难度 / 段位（通识 / 学科 / 领域 / 职业）残留 grep 清零（源码与 README；CHANGELOG 历史与规划文档中的删除记录除外）

### 0.7.0 正式发布（跳过 rc）— 与 provider 同窗

用户定版 `0.6.0` / `0.7.0`，跳过预发布（2026-12-23）。

- [x] 同窗发布 provider `0.6.0` 与 lite `0.7.0` 正式版
- [x] 线上回读：线上 `/content` 为 v4；Lite 课程页分组标题 大一 / 大二 / 大三 / 大四 / 研一，无加载错误
- [x] 课程主页学年与分组渲染由 `/content` v4 驱动（高级微观/宏观/计量 归入 研一）

### 暂不做

- 不兼容 `/content` v3：不设双字段/兼容期
- 不重写 SDK：等课程云与课堂稳定后再封装 `quanttide-course-toolkit`
