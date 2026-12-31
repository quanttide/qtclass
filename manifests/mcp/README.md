# 量潮课堂 · WorkBuddy 连接器

qtclass 接入 WorkBuddy 的连接器资产包，按开放平台 MCP + `token` 认证方案写。工具一一对应 `qtclass/src/provider` 的路由，未新增语义。

| 文件 | 内容 |
|:--|:--|
| `connector-meta.json` | 目录元数据：名称、描述、示例、`source`、`auth_mode` |
| `mcp.json` | 远程 MCP 连接参数，`Authorization: Bearer ${QTCLASS_TOKEN}` 注入 |
| `token-schema.json` | 用户填令牌的表单 |
| `icon.svg` | 图标（占位，替换为正式标识） |
| `skills/qtclass-learning/SKILL.md` | 教 Agent 查课程与班级、报名、查报名记录，含六条硬规则 |

## 工具与后端

provider 已重写为自持内容服务（v0.1.0-beta.1 起上游只有 qtcloud-auth；v0.2.0 起内容事实源在 OSS 桶，不进二进制；播放器、排期、任务、完成记录端点整体下线），工具按其现行路由写：

| 工具 | 路由 | 说明 |
|:--|:--|:--|
| `list_courses` | `GET /courses` | 课程目录，仓内数据，公开 |
| `list_classes` | `GET /classes` | 班级招生状态，仓内数据，公开 |
| `get_me` | `GET /me` | 当前登录人，转发 qtcloud-auth `/userinfo` |
| `enroll_class` | `POST /enroll` | 报名，幂等 |
| `list_my_enrollments` | `GET /enrollments` | 当前登录人的报名记录 |

`GET /levels` `/examples` `/lessons` 是页面渲染载荷的另外三类、`GET /admin/enrollments` 是管理台视图（需 `role=admin`），都不在连接器暴露——公开连接器只申请业务所需最小权限。旧包里的完成回写（`learner_id` + `task_id` + `status`）随学习云端点一起下线，README 与 SKILL 里的归属核对、去重两段论述作废：报名归属现在由服务端从令牌 `sub` 取（`store.Enrollment.Subject`），幂等由服务端保证（同人同班 `created=false` 返回既有记录），都不再依赖客户端自觉。

## 认证

`auth_mode` 取 `token`。令牌由 qtcloud-auth 签发，申请入口是账号中心的「访问令牌」页（`https://lite.auth.cloud.quanttide.com/`，`qtpat_` 前缀长期令牌，撤销即时生效）。

**provider 侧现在真的校验**——与早前「qtclass 侧没有校验」的口径相反，以 HEAD 代码为准（v0.1.1 起报名路由身份转 qtcloud-auth，HEAD 经 toolkit `pkg/identity` 统一回查 `/userinfo`）：

| HTTP | `error` | 含义 | 给用户的指引 |
|:--|:--|:--|:--|
| 401 | `authorization required` | 未带或无效 | 先去账号中心建令牌 |
| 401 | `token_revoked` | 已撤销 | 重建令牌 |
| 401 | `token_expired` | 已过期 | 重建令牌 |
| 502 | `auth upstream unavailable` | 身份云故障，不放行 | 稍后重试 |

`/courses`、`/classes`、`/levels`、`/examples`、`/lessons`、`/healthz` 是公开只读，不校验令牌。不选 `server-side` OAuth：qtclass 没有对外的 OAuth 授权端点，PAT 是现成可用的授权形态。

## 提交前待补

- **MCP Server**：provider 是普通 HTTP JSON 接口，不是 MCP。需要一个协议适配层把上表五条路由映射成 MCP 工具、原样转发 `Authorization`（校验已在 provider 侧，MCP Server 不重复做、不缓存），部署到 HTTPS 主机；
- **主机地址**：`mcp.json` 的 `url` 已按网关预定填 `https://api.quanttide.com/qtclass/mcp`（占位符过不了平台的 URL 合法性校验），该端点当前 404——MCP Server 部署上线前，审核与端侧连不上；
- **网关路由**：`api.quanttide.com` 的 `/qtclass/*` 逐条定义在 `scripts/api-gateway/deploy.sh`，provider 加 `/mcp` 后要在该脚本补一行并重跑，`/qtclass/mcp` 才可达；现网 provider 已发至 `provider/v0.2.1`（身份校验 toolkit 化已在线上），错误码口径以线上为准；
- **图标**：现为占位图，换成正式标识；
- **版本字段**：`version` 与 `minWorkbuddyVersion` 未填，定稿时补。

## 提交路径

开放平台实测流程（2026-12-09，`open.workbuddy.cn`，发布管理 → 连接器 → 创建）：四步——配置连接器（上传 zip，平台开包解析，必填 `name`/`description`/`version`，URL 必须合法 http(s)）→ 连接自测（`token` 型跳过，页面明示「当前连接器无需联通自测」）→ 确认信息（补服务类目，1–5 个；教育类目要传资质材料，选「工具 - 预约/报名」无资质要求）→ 提交审核。审核口径约 7 个工作日，三道安全扫描；通过后转「待发布」，点发布才上架，上线后任何改动递增 `version` 重新提审。
