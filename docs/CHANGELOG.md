# CHANGELOG

文档站的版本记录。每次 `docs/*` tag 对应一次发布，条目按站点内容写。首版走预发布（alpha），稳定后再转正式。

## [Unreleased]

### Changed

- 按业务定位重写 `docs/intro/index.md`：面向学校、企业与实训基地等有组织的实践教学场景，写清连接课程、招生、班级、学习过程与成果展示的稳定定位及课堂端职责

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
