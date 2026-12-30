# 开发者指南

qtclass 是课堂应用的业务仓：provider 聚合课程云与学习云，代理报名、学习进度与支付写口，并把学员作品集成为对外稳定的只读接口；lite 是学员站，studio 是生产与管理工作台，site 是展示站。

## 仓库结构

```
src/provider/   – Go 服务端（qtclass-provider）
  cmd/server/   – 装配：config / 内容来源 / 路由
  internal/     – auth、config、content、handler、learn、pay 等集成与接口
src/lite/       – React + Vite 学员站（匿名读内容，登录后报名/学习/作品/钱包）
src/studio/     – Flutter 生产与管理工作台（课程、班级管理、内容预览）
src/site/       – 展示站
docs/           – 文档站（本页所在）
manifests/      – 部署 IaC
tests/          – 端到端测试
```

## 一次请求走哪几段

以 `GET /content` 为例：

1. `cmd/server` 装配：读环境变量（`QTCLASS_API_BASE_URL` 派生课程云与学习云上游）→ 建内容来源 → 挂路由。
2. `internal/content` 按上游装配：课程云 HTTP 或本地导出目录读课程、学年字典、课时与示例；学习云读班级。
3. handler 把内容装成一次下发的载荷（`{"version":4,"levels":…,"courses":…,"cohorts":…,"lessons":…,"examples":…}`）返回。

写路径走另一条：客户端带 Bearer token → provider 校验 → 代理报名、学习进度与支付等写口到所属云，课堂端不落库。

学员作品走 `internal/learn` 集成层：优先读学习云 `GET /portfolios`（上游旧版本 404 时回退 `GET /artifacts`），并代理单件作品档案与内容流；对外暴露 qtclass 稳定路由 `/portfolios`、`/learners/{l}/portfolios/{w}`、`/learners/{l}/portfolios/{w}/content/{path...}`，不持作品数据、不接作品仓凭据、不缓存作品字节。

## 内容来源

课程、学年字典、课时与示例读课程云（`<API_BASE>/qtcloud-course`）；班级、报名、课时进度与学员作品读学习云（`<API_BASE>/qtcloud-learn`）；身份读身份云；支付代理支付云；常见问题由学员站直读支持域公开问答。qtclass 只聚合，无侧车、无自有存储；本地开发可用 `QTCLASS_CONTENT_DIR` 搭合夹具。原众包任务面（原 `GET /tasks` 与 `/content` 的 `tasks`）已随 Lite 实践页下线，不再接入 `qtcloud-crowd`。

## 与其他仓的分工

- 课程内容与验收标准：课程云（qtcloud-course）
- 班级、报名、学习进度与学员作品：学习云（qtcloud-learn）
- 身份：量潮身份云（qtcloud-auth）
- 支付：支付云（qtcloud-pay）
- 本仓：把课程与学习接成课堂端要的样子，代理写回，并对学员作品提供稳定集成接口

## 测试

```bash
cd src/provider && go vet ./... && go test ./...
cd src/lite && npx vitest run && npx tsc --noEmit
cd src/studio && flutter analyze && flutter test
```
