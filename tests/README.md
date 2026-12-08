# tests

qtclass 仓的测试。按「验什么」分三层，越往下越慢、越接近真实：

| 位置 | 层 | 跑法 | 说明 |
|------|----|------|------|
| `src/provider/**/*_test.go` | 单元 | `cd src/provider && go test ./...` | 处理器、存储、内容契约 |
| `src/lite/**/*.test.tsx` | 单元 / 组件 | `cd src/lite && npm test` | 服务层与页面交互（内容走内存夹具） |
| `tests/e2e/` | 端到端 | `./tests/e2e/run.sh` | 真身份云 → 真 provider → 真落盘 → 真浏览器，按场景组织，见 [e2e/README.md](e2e/README.md) |
| `tests/provider-lite-e2e.sh` | 集成（较早） | `./tests/provider-lite-e2e.sh` | provider 内容下发 → 网关形态 → lite 壳渲染；不含身份与报名。栈搭建已收进 `e2e/`，此脚本保留历史 |

## 端到端为什么单独一个目录

场景之间有前后依赖（报名要先注册拿到真 token），且每跑一次都要起四层服务。把它隔在 `tests/e2e/` 里，场景清单、依赖关系、栈拓扑写在 `tests/e2e/README.md`，根目录这份只做索引。

## 历史脚本

`run-tests.sh`、`find-position.sh`、`lib/common.sh`、`screenshots/`、`report.txt` 属于早期 studio（Flutter）界面验证，靠窗口截图比对，与现在的 provider / lite 链路无关，未清理。
