# Changelog

> 组件版本记录在各组件 CHANGELOG：`src/studio/CHANGELOG.md`、`src/lite/CHANGELOG.md`、`src/site/CHANGELOG.md`。

## [Unreleased]

- lite/v0.5.4：「我的」页加注册入口——登录／注册两态，注册即进登录态

- provider/v0.1.0-beta.2：`GET /content` 五类内容一次下发（课程/班级/示例/课时/任务，带 version）+ 跨域支持
- lite/v0.5.3：只留壳——内容全部改由 provider 下发，新增内容闸门与未知块降级（登录态铺开一并发布）

- provider/v0.1.0-beta.1：重写为仓内自持内容服务——上游只依赖 qtcloud-auth，内容数据文件进仓（courses 与 studio 同源、cohorts 自 lite 导出），`GET /courses|/cohorts` 原样下发、`GET /me` 身份转发；播放器/回写端点下线（studio 走本地资产兜底）

- ROADMAP 全系按 v0.1 目标（固定一版数据模型）重写：root 总纲 + site / studio / lite / provider / cli 五份 scope——各端静态探针纪律、模板侧与实践侧分工、服务端等待契约不超前、收口顺序（契约 → 服务端 → 双引擎 → 付费 → 冻结）对齐产品路线

## [0.0.2] - 2026-05-16

- 课时详情页和数据模型

## [0.0.1] - 2026-05-08

- 初始化项目结构和文档
- 实现 qtclass-studio 课堂管理原型
