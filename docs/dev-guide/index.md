# 开发者指南

qtclass 是课堂应用的业务仓：`provider` 聚合课程云与学习云，代理报名、学习进度与支付写口，并把学员作品集成为对外稳定的只读接口；`lite` 是学员站，`studio` 是生产与管理工作台，`site` 是展示站，`cli` 是跨服务调用方骨架。

## 仓库结构

```
src/provider/   – Go 服务端
src/lite/       – React + Vite 学员站（匿名读内容，登录后报名 / 学习 / 作品 / 钱包）
src/studio/     – Flutter 生产与管理工作台（课程、班级管理、内容预览）
src/site/       – 展示站
src/cli/        – 命令行骨架
docs/           – 文档站（本页所在）
manifests/      – 部署 IaC
tests/          – 端到端测试
```

各端分工与上游归属见 [课程云与学习云的关联设计](provider.md)；接口与页面规格见 [Provider API 参考](../api-references/provider.md)。

## 本地验证

```bash
cd src/provider && go vet ./... && go test ./...
cd src/lite && npx vitest run && npx tsc --noEmit
cd src/studio && flutter analyze && flutter test
```

端到端：`./tests/provider-lite-e2e.sh` 起真栈验内容载荷与学员站渲染；界面走查用 `./tests/run-tests.sh`。测试夹具一律合成数据，不拿线上数据当夹具。

改接口前先看 [Provider API 参考](../api-references/provider.md) 的字段与错误码；为什么这么设计不写在本页，归软件工程档案。
