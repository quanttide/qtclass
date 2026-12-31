---
name: qtclass-learning
description: 在量潮课堂看课程与在招班级、报名班级、查自己的报名记录。触发场景：用户提到量潮课堂、课程、班级、招生、报名、报名记录。
---

# 量潮课堂 · 课程与班级报名

量潮课堂的连接器只做两件事：看内容（课程目录、班级招生状态）、办报名（报名班级、查自己的报名记录）。身份一律以身份云（qtcloud-auth）为准：报名记录的归属由服务端从令牌取，客户端不传身份字段。

排期、任务、完成记录回写这条链路不在本连接器内——不要向用户承诺任务进度、学习档案或完成回写。

## 工具总览

| 工具 | 用途 | 对应接口 | 关键返回 |
|---|---|---|---|
| `list_courses` | 课程目录 | `GET /courses` | `courses[]` 课程目录条目 |
| `list_classes` | 班级招生列表 | `GET /classes` | `id`、`course`、`name`、`status`、`quota`、`window`/`start`、`apply` |
| `get_me` | 当前登录人 | `GET /me` | 身份云账号信息（`sub`、`username`、`role` 等）；无效令牌 401 |
| `enroll_class` | 报名一个班 | `POST /enroll` | `enrollment`（`classId`、`createdAt`）、`created`；重复报名 `created=false` 返回既有记录 |
| `list_my_enrollments` | 我的报名记录 | `GET /enrollments` | `enrollments[]`（`classId`、`createdAt`） |

班级字段按班不同：`quota`、`window`、`start`、`apply`、`signup` 不是每班都有，以实际返回为准。`GET /levels` `/examples` `/lessons`（页面渲染载荷的其余三类）与 `GET /admin/enrollments`（管理台视图，需 `role=admin`）不在连接器暴露。

## 推荐工作流

1. 查课程、查班级用 `list_courses`、`list_classes`；`status` 为 `recruiting` 才可报名。
2. 用户要报名时先列在招班级让他确认是哪个——同课程不同期名相近，把候选摆出来让他指，不猜。
3. 报名调 `enroll_class`，只传 `classId`；成功后把班级信息与 `created` 复述给用户。
4. 查「我报过什么」用 `list_my_enrollments`；拿不准当前登录人先 `get_me`。
5. 遇 401 按错误码给指引，不要合并成「登录失败」。

## 硬规则

- 报名单位是班级，只认服务端班级表的既有 id：`enroll_class` 只传 `classId`，缺了报 400 `classId required`，班级不存在报 404 `class not found`——id 不对就回候选列表重新选。
- `status` 非 `recruiting` 一律拒（409 `class not open for enrollment`，带实际 `status`）：以服务端返回为准，不拿客户端看到的状态当依据。
- 身份不自报：`get_me`、`enroll_class`、`list_my_enrollments` 只靠 `Authorization: Bearer` 头，请求体与查询参数里没有、也不许编造身份字段；归属由服务端从令牌 `sub` 取。
- 报名幂等：同人同班重复报名不报错，`created=false` 返回既有记录——这不是失败，不要重试或改参数再报。
- 令牌错误三码分开说：`token_revoked`（已撤销）、`token_expired`（已过期）→ 去账号中心「访问令牌」页重建令牌；`authorization required`（未带或无效）→ 先建令牌再试；502 `auth upstream unavailable` 是身份云故障，稍后重试。
- 不承诺本连接器没有的能力：任务进度、学习档案、完成回写都不在当前接口里，向用户说清没有而不是编一个调用。
