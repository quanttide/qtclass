# CONTRIBUTING

qtclass 站点包（`apps/qtclass/src/site`）的文件规范与维护规范。项目介绍见 [README.md](./README.md)，待办与路标见 provider plan（`GET /repos/qtclass/scopes/site/versions/v0.2.2/plan`）。

## 文件规范

### 目录职责

内容与代码分离：具体内容进包级 `data/`，`src/` 只放代码。

| 路径 | 放什么 |
|------|--------|
| `data/home/*.md` | 首页介绍，上游宣传册 `qtclass/index.md` 的静态副本 |
| `data/classroom/*.md` | 班级招生公告，上游宣传册 `qtclass/classroom/` 的静态副本 |
| `data/practice/*.md` | 实践模式介绍，取自教学实践准则的公开口径 |
| `data/learning/**` | 旧训练营与价格副本，暂无消费方，待归属 |
| `src/models/` | 数据结构、类型与装载，不含页面逻辑 |
| `src/pages/` | 页面组件，一条路由一个文件；同类多页面建子目录 |
| `src/components/` | 跨页面复用组件 |
| `src/utils/` | 与业务无关的通用处理 |
| `src/routes.ts` | 路由路径与链接地址 |

### 命名

页面与组件文件用 `PascalCase.tsx`，文件名与默认导出组件同名。模型与工具文件用 `camelCase.ts`。测试与被测文件同目录同名，后缀为 `.test.ts` 或 `.test.tsx`。CSS 类名用 `camelCase`。

内容文件的 slug 取自文件名（去掉扩展名），URL 由 slug 构成，**改名即改 URL，已发布的外链会失效**。内容文件名用 `kebab-case.md`。

### 内容文件格式

内容文件（`data/` 下）首部必须带 frontmatter 的 `title` 与 `description`。元数据由装载层解析，渲染正文前会被剥离，不出现在页面上。frontmatter 用 `js-yaml` 解析（见 `src/utils/frontmatter.ts`），值中含「: 」时必须加引号，否则整段解析失败并按无元数据处理。课堂卡片上的名称、状态、期次、价格与摘要另在 `src/models/classroom.ts` 的 `CLASSROOM_COURSES` 维护，不依赖正文标题。

正文标题用一级，章节用二级、三级。段落之间空一行，列表、引用块、代码块各自独立成段，代码块标注语言。表格用 GFM 语法：必须有分隔行，否则按普通文本渲染。

渲染由 `react-markdown` 加 `remark-gfm` 负责，支持标题、列表（含嵌套）、引用块、代码块、GFM 表格、水平线、自动链接、删除线、任务列表，以及行内加粗、斜体、行内代码与链接。代码高亮与智能引号不在默认范围，需要时另加插件。

原始 HTML 默认不作为元素解析，内容不经 `dangerouslySetInnerHTML`；这不代替来源把关，`data/` 内容仍须来自可信来源。

### 内容装载

内容一律经 `src/models/` 装载，页面不直接读文件。`import.meta.glob` 使用根锚定路径（`/data/...`），相对路径在 CI 与本地容易不一致。

课堂卡片元数据在 `src/models/classroom.ts` 的 `CLASSROOM_COURSES` 与 `CUSTOM_OFFERS` 单一定义；班级详情正文按 slug 从 `data/classroom/` 装载，未知 slug 返回未找到。首页与实践页各自经 `import.meta.glob` 读取单篇正文。

### 路由

新增或改动页面时同时改两处：`src/routes.ts` 的 `ROUTE_PATHS` 与链接构造函数、`src/App.tsx` 的 `AppRoutes`。页面内不写路由字面量，链接一律取 `routes.ts` 的构造函数。

### 测试

路由新增或变更时，在 `src/App.test.tsx` 的 routes 表增删对应行；渲染相关的变更补 `src/components/Markdown.test.tsx`；元数据解析与剥离的变更补 `src/utils/frontmatter.test.ts`；课堂卡片、班级详情与实践页的变更补对应 `src/pages/*.test.tsx`。测试环境为 jsdom 加 Testing Library，配置见 `vitest.config.ts`。

## 维护规范

### 内容同步

`data/home/index.md` 与 `data/classroom/*.md` 是宣传册（`quanttide-tech` 数据仓 `data/brochure/qtclass/`）的静态副本，人工同步：

1. 上游新增或修改后，复制对应 `*.md` 到 `data/` 的相同位置；课堂副本补 frontmatter 的 `title` 与 `description`
2. 逐文件比对确认正文一致：`diff <上游文件> <站点文件>`（frontmatter 除外）
3. 同步结果记入 CHANGELOG

`data/practice/index.md` 取自教学实践准则（`docs/handbook/qtclass/practice/index.md`）的公开口径，只保留可对外的事实，不整篇搬运。

站点与上游不得各改一份：内容改动先改上游，再回流站点。班级卡片文案在 `src/models/classroom.ts`，正文改动仍从宣传册回流。

### 验证

提交前三项本地全绿：

```bash
npm test        # Vitest，含路由冒烟与 markdown 渲染
npm run build   # tsc -b && vite build
npm run lint    # eslint
```

`tsconfig.app.json` 开启了 `strict`、`noUnusedLocals`、`noUnusedParameters`，未使用的导出与变量会直接导致构建失败。

### 提交

使用 Conventional Commits，范围取 `site`：

```text
feat(site): 学习页新增价格板块
fix(site): 表格未包 table 导致样式失效
docs(site): 更新 README 目录树
```

本包是 `quanttide-tech` 子模块 `apps/qtclass` 的一部分，分层提交：先在本仓库提交推送，再回父仓库同步指针。

```bash
git add apps/qtclass
git commit -m "chore: update qtclass submodule"
git push
```

禁止在父仓库直接修改本包文件。

### 验收

一个改动从交回到上线走四步，每步把一道关：

1. **交回前三绿**（交付方）：`npm run build && npm run lint && npm test`。仓库没有 PR CI，这三条不自动跑，交回前必须本地全绿。
2. **审 diff 对单**（审方，AI 或维护者）：对照 provider plan（site v0.2.2）清单逐条核，重点两条——`git diff --stat` 不得出现 `data/learning/` 与 `tasks/`（上游副本与待迁内容），新逻辑必须带测试；同时本地实跑三绿。
3. **本地预览走查**（需求方，merge 前）：交付方起 `npm run dev`，需求方对着 provider plan 验收清单逐条过页面。没过不 merge，改完重来第 1、2 步。
4. **merge → 切 tag → 线上复核**：merge main 不部署（部署由 `site/*` tag 触发，见下节）；打标签部署后开 `class.quanttide.com` 复核页面正常、入口 URL 返回 200，确认 CDN 入口页已是新版。

### 版本与发布

版本记在 `src/site/CHANGELOG.md`，未发布的变更写进 `## [Unreleased]` 段。发布时把该段定版为 `## [X.Y.Z] - YYYY-MM-DD`，同步 `package.json` 的 `version`，打 `site/vX.Y.Z` 标签推送。标签触发 `.github/workflows/deploy-site.yml`：构建后上传 OSS 桶 `qtclass-site`，刷新 CDN `class.quanttide.com`。仓库根 `CHANGELOG.md` 只记仓库级大变更，不写本包细节。

### 待办与路标

规划正本在 provider plan（`GET /repos/qtclass/scopes/site/plans`，当前 `v0.2.2`）；条目完成后从 plan 清掉，结论若仍有价值，并入 README 或 CONTRIBUTING，不留在已勾选的条目里。

### 内容红线

站点为公开部署，`data/` 下的内容随构建产物公开发布，不放未脱敏的客户信息、经营敏感信息与内部链接。
