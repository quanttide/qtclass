# 量潮课堂 (`qtclass`)

量潮课堂的教学端：课程内容由课程云定义，报名与学习进度由学习云记账；本仓提供各端客户端与聚合 API，身份走量潮身份云，本仓不自建账号体系。

## 入口

| 入口 | 地址 | 能做什么 |
|:-----|:-----|:---------|
| 展示站 | <https://class.quanttide.com> | 课堂介绍、标准课招生与校企定制合作 |
| 学员站（Lite） | <https://lite.class.quanttide.com> | 匿名读课程与课时；登录后报名、看学习进度与学员作品、管理钱包与常见问题 |
| 管理台（Studio） | <https://studio.class.quanttide.com> | 生产与管理工作台：课程、班级管理与内容预览 |
| 接口 | <https://api.quanttide.com/qtclass> | 课程内容、班级报名、学习进度、学员作品、身份与支付代理，见 [API参考](docs/api-references/provider.md) |
| 文档站 | <https://docs.class.quanttide.com> | 介绍、用户指南、API 参考、开发者指南 |

## 各端

| 端 | 路径 | 技术栈 | 角色 |
|:---|:-----|:-------|:-----|
| 展示站 | `src/site` | React + Vite | 招生门面：课堂介绍、标准课招生、校企定制合作、实训基地模式介绍 |
| Studio | `src/studio` | Flutter | 生产与管理工作台：课程、班级管理与内容预览 |
| Lite | `src/lite` | React + Vite | 学员站：匿名读课程与课时，登录后报名、学习进度、学员作品、钱包与常见问题 |
| Provider | `src/provider` | Go | 数据面，聚合课程云与学习云（含学员作品稳定接口）、身份验签与支付代理；客户端唯一依赖的服务端 |
| CLI | `src/cli` | Rust | 骨架，内置 skills 框架（对齐 qtcloud-cli） |

## 仓库结构

```
qtclass/
├── src/                    # 源代码，各端一个包
│   ├── site/               #   展示站 · React + Vite
│   ├── studio/             #   生产与管理工作台 · Flutter
│   ├── lite/               #   学员站 · React + Vite
│   ├── provider/           #   数据面 · Go
│   └── cli/                #   命令行 · Rust
├── docs/                   # 文档站源（MyST；docs/* tag 构建并部署）
│   ├── intro/              #   简介（课堂、课程、学习）
│   ├── user-guide/         #   用户指南
│   ├── api-references/     #   Provider API 参考与 Lite 页面参考
│   └── dev-guide/          #   开发者指南（各端分工与本地验证）
├── manifests/
│   ├── terraform/          #   云资源 IaC（OSS、FC 等）
│   └── mcp/                #   WorkBuddy 连接器资产
├── scripts/                # 运维与开发脚本
└── tests/                  # 端到端场景（起真栈跑），见 tests/README.md
```

各端规划见根目录 `ROADMAP.md` 与 `TODO.md`；根目录 `CHANGELOG.md` 记跨端收口，`STATUS.md` 是状态快照。

## 开发与测试

| 层 | 跑法 |
|:---|:-----|
| Provider 单元 | `cd src/provider && go test ./...` |
| Lite 单测 / 组件 | `cd src/lite && npm test` |
| Studio 单测 | `cd src/studio && flutter test` |
| 端到端场景 | `./tests/run-e2e.sh`（起真栈：身份云 → 网关 → provider → lite） |

端到端的场景依赖与栈拓扑见 [tests/README.md](tests/README.md)；改动流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 文档

- 在线：<https://docs.class.quanttide.com>
- 源码：`docs/`，推 `docs/*` tag 触发构建与部署
- 简介：[docs/intro/index.md](docs/intro/index.md)（含课程 [course.md](docs/intro/course.md)、学习 [learn.md](docs/intro/learn.md)）
- 接口：[Provider API 参考](docs/api-references/provider.md)
- 分工：[开发者指南](docs/dev-guide/index.md)
