# qtclass-provider

qtclass 的数据面，应用侧集成层：内容数据仓内自持，为 Studio / Lite / Site 提供统一数据通道。上游依赖只有 qtcloud-auth（身份），不依赖课程云 / 学习云。

## 运行

```bash
LISTEN_ADDR=:8080 \
QTCLASS_API_BASE_URL=https://api.quanttide.com \
go run ./cmd/server
```

## 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/courses` | 课程目录契约（`{"courses":[...]}`，与 `src/studio/assets/course_list.json` 同源） |
| GET | `/cohorts` | 班级载荷（招生状态、限额、报名窗口与入口，与 `src/lite/data/cohorts.ts` 同源） |
| GET | `/me` | 身份转发：携带 Bearer token 转发 qtcloud-auth `/userinfo`，无凭据 401 |
| GET | `/healthz` | 健康检查 |

## 数据出处

仓内数据是缓存不是事实源：带出处、可重建，回灌以云为准。

- `internal/content/data/courses.json`：复制自 `src/studio/assets/course_list.json`（Studio 课程目录，播放器本地兜底同款）
- `internal/content/data/cohorts.json`：自 `src/lite/data/cohorts.ts` 导出（班级四条，AI编程／AI创意／AI办公／生产实习）

## 路线

路线图见 `ROADMAP.md`。任务书与任务实例分离、状态表即流程定义、自带存储（learner × criterion）是 v0.1 后续施工项；写入端点（意向、完成回写、任务领取）待存储落地后恢复。
