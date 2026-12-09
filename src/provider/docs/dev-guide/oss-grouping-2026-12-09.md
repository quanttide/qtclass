# OSS 按云分组：存储结构与领域分解同构

2026-12-09 定稿口径：agent 推测意图 → 用户批「准确」后落此文档。对应发布 `provider/v0.2.1`。

## 意图（一句话）

数据出代码之后要归领域：桶不再按「provider 的一堆内容」堆放，而是按四朵云分区——
存储结构与领域分解（课程云 / 学习云 / 众包云 / 身份云）同构。provider 只是当前唯一的读写方，
不是这些数据的主人。

## 五条依据

1. **分组名就是四朵云的仓名**（quanttide-course / learn / crowd / auth），不是按文件类型或页面功能分的。
   对齐的是领域轴：数据按它归哪朵云住，不按它长什么样住。
2. **对象键 = 本地目录相对路径**（仓内测试快照与 OSS 同构）——「目录即语义」落到存储上：
   一份数据属于哪朵云，看路径就自明，人不查表、程序不查表（provider 里只有一张 `fileKeys`）。
3. **`auth/` 明知没数据也进结构**——预留即架构声明：四云全覆盖，分区是完整的，后续数据进来
   都有确定的家，不必再设计一次。桶的定位随之改变：从「provider 的桶」变成
   **qtclass 应用按云分区的数据底座**。
4. **为两件将来的事预先画好运动线**：
   - **回流**：provider 当初从「聚合课程云 / 学习云」改成自持，代码里一直留着
     「仓内是缓存不是事实源，回灌以云为准」——平铺 `content/` 时这句话没有落点；
     分组后哪朵云收回自己的数据就搬哪个组，搬家 = 改一个前缀。
   - **按组治理**：同桶内前缀即权限边界（将来可只给某个只读服务 `learn/*`），
     版本、加密、审计、跨领域统计都按组看得清。
5. **对外契约冻结**：API 一个字节没改、载荷 `version` 仍为 1——意图在数据治理侧，
   不在服务接口侧。

## 结构（2026-12-09 `aliyun oss` 实测，桶内恰好 6 个对象）

```
oss://qtclass-provider/           cn-hangzhou · ACL private · SSE AES256 · 版本控制开
├── course/   courses.json (7,979) · lite-courses.json (2,924) · lessons.json (147,667) · examples.json (513)
├── learn/    cohorts.json (3,518) · enrollments/{班}/{sub}（一条一对象，同人同班同键幂等；当前 0 条）
├── crowd/    tasks.json (24,542)
└── auth/     预留组，本仓无对象——身份事实源在身份云
```

## `fileKeys` 对照表（`internal/content/source.go`）

| OSS 键 / 本地相对路径 | 契约 | 内容 |
|---|---|---|
| `course/courses.json` | Studio 课程目录 | 五门课 + stages/lessons（与 `src/studio/assets/course_list.json` 同源） |
| `course/lite-courses.json` | Lite 课程清单 | 五门在开课程的 `name/slug/track/level/audience/summary/modules/online` |
| `course/lessons.json` | Lite 课时 | 26 课时，steps 内 note/copy/code/link/image 五类内容块 |
| `course/examples.json` | 课程主页示例 | 官方版示例条目 |
| `learn/cohorts.json` | 班级载荷 | 四个班的招生状态、限额、报名窗口与条件 |
| `crowd/tasks.json` | 实践页任务 | 试用 / 提案 / 贡献 / 反馈，带结构化 detail |
| `learn/enrollments/{班}/{sub}` | 报名记录（写入面） | 一条一对象；键编解码见 `internal/store/ossstore.go` |

## 怎么改

- **改内容**：`ossutil cp -r tests/fixtures/content/ oss://qtclass-provider/ --force`
  （对象键与本地同构），最多 60 秒生效；不改代码、不发版。
- **改分组**：改 `source.go` 的 `fileKeys`（及 `ossstore.go` 的 `enrollPrefix`）→ 迁移 OSS 对象
  → 仓内 `tests/fixtures/content/` 同构移动 → 起一版 provider；两侧键永远同名同路径。
- **刷新测试快照**：从 OSS 拉回 `tests/fixtures/content/`（快照不进镜像、不被服务读取）。

## 验证记录

- `provider/v0.2.0` 数据移出二进制 → `provider/v0.2.1` 分组重排；迁移顺序保证不中断：
  先传新键 → 发版 → 新实例首读 200 → 删旧 `content/` 平铺键 → 等 60 秒缓存过期再打 200，
  证明线上只读新键。
- 回归：go 全绿、lite 88 例、e2e 42 断言（e2e 用 `QTCLASS_CONTENT_DIR` 指向同构快照目录）。
