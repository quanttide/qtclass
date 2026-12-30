# CHANGELOG

文档站的版本记录。每次 `docs/*` tag 对应一次发布，条目按站点内容写。首版走预发布（alpha），稳定后再转正式。

## [Unreleased]

### Changed

- 发布后更新 docs scope 规划：`ROADMAP.md` 明确正式版（`v0.1.0` / `v0.2.0` 候选），`TODO.md` 明确预发布版本（`rc.1` 下一批 / `v0.2.0-alpha.1` 候选）；主 scope `ROADMAP.md`/`TODO.md` 同步 docs 基线与批次
- 按“学习以班级为中心组织作业，以作业为中心组织作品”改写 `docs/intro/index.md`、`intro/learn.md`、用户指南学习段与 Lite 页面参考（学习 Tab / 新增班级页 / 作业页 / 作品详情），标注规划中并注册 `class.md`；开发者指南与 Provider 文档补作业与作品归属接口依赖，原全站作品 Gallery 方案标为取消
- 按文档格式章程整理 `docs/api-references/provider.md` 与 `docs/dev-guide/provider.md`：参数与容错表改为列表，支付代理路由拆表并将长说明移入正文，补充段落过渡；`docs/dev-guide/provider.md` 格式检查无命中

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
