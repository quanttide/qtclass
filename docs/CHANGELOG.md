## [Unreleased]

## [0.2.0-alpha.3] - 2027-01-02

### Changed

- 新增预发布环境 staging 部署目标：发布到 `qtclass-staging-docs` 桶与 `docs.class.quanttidetech.com`。
- 部署触发改为 GitHub Release published：预发布 release 走 staging，正式 release 走 prod。

## [0.2.0-alpha.2] - 2027-01-01

### Fixed

- 文档站部署去掉 CI ossutil 不支持的目录排除参数：先传 `_assets/`，再传页面，最后补 `_assets/` 长缓存头。`docs/v0.2.0-alpha.1` 因该步失败未发布，由本版替代。

## [0.2.0-alpha.1] - 2027-01-01

### Changed

- 开发者指南关联设计按六节重排：标题改为「qtclass 与上游云的关联设计」，按定位与全景、上游职责划分、数据关联、典型链路、硬约束、当前不覆盖组织；上架口径并入课程云一行，删除「课堂端自己写的只有这些」重复节，班级关联键写明学习云班级 `id`。
- Provider API 参考去重收口：去掉重复的存储/认证说明与「以上为……如上」式收尾；支付代理合并为一张接口表与规则、字段形状两段；`/content` 相关旧说明清理，作业归属移入「当前未提供的能力」。
- Lite 页面参考与代码对齐：主线改为当前选课 → 报名 → 按班级学习 → 浏览学员作品；学习 Tab 写明学员作品分区与 `/learning/works` 清单页；班级页与作业页明确标规划中；删除重复的降级与 Gallery 说明。
- 用户指南与简介改回当前已上线行为，去掉尚未实装的班级页、作业页与作品列表叙述。
- Studio 页面参考去掉重复的工作台规范段落；班级页标明只读；线框补充账目侧栏说明。
- 入口与术语同步：首页与开发者指南入口改为「qtclass 与上游云的关联设计」；Studio 统一为工作台只读口径；README 同步。
- 文档站部署先传哈希资源再传页面（排除 `_assets/`），避免部署窗口触发 MyST no-css 兜底对话框。

### Fixed

- 作品与作品详情线框去掉真实学员姓名，改为示例学员。
- Provider API 参考 `/lessons` 的场景 `id` 占位改为 `<Scene.id>`。

> `docs/v0.2.0-alpha.1` 未发布：Deploy Docs 失败，由 `docs/v0.2.0-alpha.2` 替代。

## [0.1.3] - 2026-12-31

### Changed

- 班级口径统一为 class：Provider API 参考的 `/classes` 路由、`classes` 键、`classId` 字段与 `class not found` 等错误码同步改写。
- `GET /content` 聚合接口拆除：Provider API 参考改为 `/levels` `/courses` `/classes` `/examples` `/lessons` 五个只读接口，去掉 `version` 与聚合载荷字段说明；课程目录补 Lite 课程字段。
- `docs/dev-guide/provider.md` 重写为四家上游的关联与边界；移除管理员改班级接口 `PUT /admin/cohorts/{id}` 的契约与说明（provider 不再代理班级写回）；Studio 页面参考的班级详情去掉「下一步」「编辑字段」按钮，首页待处理改按报名人数列出。
- 测试目录不再保留 `.sh` 脚本：删除旧 shell 测试脚本，端到端一律走 pytest。

## [0.1.2] - 2026-12-31

### Changed

- 文档站只留读者要读的内容：移除实现细节（内部包与装配、缓存与降级参数、环境变量、一致性测试、验证命令中的内部路径、集成层回退口径、鉴权验签方式），工程认识与设计判断改由软件工程档案承载
- 开发者指南按两页组织：`docs/dev-guide/index.md` 为入口（各端分工、仓结构、本地验证），并指明改接口看 API 参考、设计原因不在站点；`docs/dev-guide/provider.md` 收束为课程云/学习云的关联设计（职责、数据归属、关联方式、上架口径、边界）
- 移除 `docs/dev-guide/studio.md`（架构决议）与 `docs/dev-guide/use-cases/class-enrollment.md`（层层走查的用例记录），并从站点目录注销
- `docs/api-references/provider.md` 作品集示例脱敏：学员姓名与 slug 改为示例值
- `src/provider/ROADMAP.md` 与 `src/provider/TODO.md` 移除指向已删小节的失效链接

## [0.1.1] - 2026-12-31

### Added

- 开发者指南新增班级报名用例正本（含不收费/不原子/取消窗口三条口径）与 provider 应用层定性、规划决策记录；报名用例页注册进站点目录

## [0.1.0] - 2026-12-31

### Changed

- 汇总 beta.1/beta.2 已交付：文档四区边界写入 `CONTRIBUTING.md`，介绍、用户指南、开发者指南与 Provider/Studio API 参考按现行产品重写；补学员作品稳定接口、`/content` v4 学年模型、支付与鉴权口径；文档站注册 MyST 目录并进入 beta
- 按“学习以班级为中心组织作业，以作业为中心组织作品”重整 Lite 学习方案：改写 `docs/intro/index.md`、`intro/learn.md`、用户指南学习段与 Lite 页面参考（学习 Tab / 班级页 / 作业页 / 作品详情），新页面标注规划中并注册 `class.md`；开发者指南与 Provider 文档补作业与作品归属接口依赖，原全站作品 Gallery 方案标为取消
- 整理 `docs/api-references/provider.md` 与 `docs/dev-guide/provider.md` 格式；更新 docs scope 规划与状态，定版 `docs/v0.1.0`

## [0.1.0-beta.2] - 2026-12-30

### Changed

- 把文档分区边界写入 `CONTRIBUTING.md`：介绍写稳定定位与概念、用户指南写当前版本操作、开发者指南写架构与设计决议、API 参考写接口契约与页面规格；同一事实只在一处写
- 按定位重写 `docs/intro/index.md`、`course.md`、`learn.md`：突出有组织的实践教学场景、课程/班级/学习/作品的概念关系与课堂端职责，去除会随平台迭代变化的入口、页面与功能细节
- `docs/user-guide/index.md` 承接当前版本的学员操作说明（课程展示、匿名课时阅读、班级报名、学习进度、作品集、我的账号与钱包）
- 清理开发者指南与 API 参考的边界：Studio 页面规格移入 Studio 页面参考，Provider 配置归开发者指南；API 参考删除实现路径与规划口吻，Lite 页面参考去除代码路径与未来版本表述
- 更新 `docs/index.md` 的栏目说明，使其与四区职责一致

## [0.1.0-beta.1] - 2026-12-30

### Changed

- 文档按新 intro 重写并对齐现行产品：移除理论课/实践课、微专业、训练营与付费/VIP/免费学员等旧口径，移除 Studio 学员上课端、实践页与众包任务等过时表述；README、用户指南、开发者指南、Provider/Studio API 参考改按学员旅程与当前职责叙述，补学员作品稳定接口、学习云班级/报名/进度与 `/portfolios` 集成、`/content` v4 载荷和 Studio 管理工作台定位
- 新增「介绍」课程与学习模块简介（`intro/course.md`、`intro/learn.md`）并注册 MyST 目录；用户指南改为学员旅程叙事
- 文档站进入 beta：新增 docs scope 规划 `docs/ROADMAP.md`（正式线）与 `docs/TODO.md`（预发布线），并纳入主 scope 版本列车
- API 参考更新支付代理契约：`POST /orders` 服务端定价（必须带 `product_id`、拒绝客户端 `amount`），补 `GET /wallet` / `GET /wallet/transactions` / `GET /orders/{id}` 返回字段
- API 参考与 provider README 更新鉴权方式：本地 RS256 验签（公钥取身份云 `/jwks` 或静态公钥）、认证失败口径（`authorization_required` / `token_expired` / `auth_upstream_unavailable`）与管理端角色回查说明
- API 参考与开发指南更正 `/content` 课时 `sortOrder` 口径：取课程云 `/lessons` 返回顺序（课程蓝图摊平），不再声称取 `stages` 编排

## [0.1.0-alpha.4] - 2026-12-21

### Changed

- 容错口径更正：众包失败冷却与缓存 TTL 分开（缓存 60 秒、失败冷却 10 秒），传输错误重试一次

## [0.1.0-alpha.3] - 2026-12-21

### Changed

- API 参考与开发指南补记 `/content` 课时载荷的 `sortOrder`：课时顺序取课程云课程阶段编排，缺省退回课时短名排序

## [0.1.0-alpha.2] - 2026-12-10

### Changed
- 开发者指南排在 API参考之前：先看仓库结构与一次请求，再查端点字段

## [0.1.0-alpha.1] - 2026-12-10

### Added
- 文档站首版：介绍（课程体系、三个入口、课程云与学习云的分工）、用户指南（入口、学一门课、完成记录、账号）、API参考（沿用既有接口参考）、开发者指南（仓库结构、一次请求走哪几段、内容来源）。
