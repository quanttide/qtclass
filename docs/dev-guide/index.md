# 开发者指南

qtclass 是课堂应用的业务仓：`provider` 聚合课程云的内容与学习云的班级、学员作品数据，并提供报名、身份与支付代理接口；`lite` 是学员站，`studio` 是生产与管理工作台（课程、班级查看与课时预览），`site` 是静态展示站，`cli` 是跨服务调用方骨架。

## 仓库结构

```
src/provider/   – Go 服务端
src/lite/       – React + Vite 学员站（匿名读内容，登录后报名 / 学习 / 作品 / 钱包）
src/studio/     – Flutter 生产与管理工作台（课程、班级查看、课时预览）
src/site/       – 展示站
src/cli/        – 命令行骨架
docs/           – 文档站（本页所在）
manifests/      – 部署 IaC
tests/          – 端到端测试
```

各端分工与上游归属见 [qtclass 与上游云的关联设计](provider.md)；建模取向见 [班级在前，课程在后](modeling.md)；接口与页面规格见 [Provider API 参考](../api-references/provider.md)。

## 本地验证

```bash
cd src/provider && go vet ./... && go test ./...
cd src/lite && npx vitest run && npx tsc --noEmit
cd src/studio && flutter analyze && flutter test
```

端到端：`python3 -m pytest` 起真栈验内容接口、报名与学员站渲染（`-m "not browser"` 跳过浏览器场景）。测试夹具一律合成数据，不拿线上数据当夹具。

改接口前先看 [Provider API 参考](../api-references/provider.md) 的字段与错误码；为什么这么设计不写在本页，归软件工程档案。
