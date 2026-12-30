# qtclass-lite ROADMAP

现状见 [`STATUS.md`](STATUS.md)；本文件只写 lite 正式版规划；发布安排见 [`TODO.md`](TODO.md)。版本号由用户拍板；本文不改 `package.json`、锁文件与 CHANGELOG 版本节、不打 tag。

## 正式版

### `v0.7.3`（已发布）

2026-12-28 发布：微信式三 Tab“课程 / 学习 / 我的”；学习 Tab 为“我的班 + 学员作品”平铺，作品另有全站 Gallery `/learning/works` 与作品详情 `/learning/works/:learnerSlug/:workSlug`。

### 下一正式版（版本号待用户确定）：学习以班级为中心组织作业，以作业为中心组织作品

#### 页面与路由

| 页面 | 路由 | 职责 |
|:--|:--|:--|
| 学习 Tab | `/learning` | 只列“我的班”与进度/待续课时，不铺作品 |
| 班级页 | `/learning/classes/:classId` | 班级信息与个人进度；按教学顺序列作业 |
| 作业页 | `/learning/classes/:classId/assignments/:assignmentId` | 只列该作业下的作品 |
| 作品详情 | `/learning/works/:learnerSlug/:workSlug` | 保留渲染与重试；显示所属班级与作业，返回作业页 |
| 旧全站作品 Gallery | `/learning/works` | 取消，重定向回 `/learning` |

#### 范围

- 学习 Tab：移除“学员作品”分区、作品卡与“查看全部”入口；班级卡片保留进度/待续课时/标记学完，增加进入班级页入口。
- 班级页：新增压入页；已登录且已报名显示个人进度，未登录/未报名只读看作业；加载、失败、无作业均有状态与去向。
- 作业页：取代原 Gallery；只展示该作业下的作品；作品卡有 slug 进作品详情，无 slug 回退原始出处，dead 显示“已失效”。
- 作品详情：保留 `PortfolioFrame` 渲染、重试与异常回退；展示班级与作业；顶栏返回作业页，深链直达回学习 Tab，404 回退学习 Tab。
- 数据：作品带作业归属；按班级取作业、按作业取作品；通过 qtclass 稳定接口取得，直连学习云仅作本地/网关未就绪的临时降级；不在前端把全站作品按作业分组。
- 清理：移除全站作品 Gallery 页面与学习 Tab 作品分区组件；不在前端做学员目录 join 生成作品归属；取消班级/类型全局筛选。
- 不做：不新增第四个底部 Tab；不做作品写操作与作业提交/批改；不改 `/content` v4、报名、支付、钱包、FAQ 既有链路。

### R3「我的作品」（版本号待用户确定）

- 依赖身份云 `sub` 与学习云 `learner_id`/slug 映射；在“学习 Tab → 班级 → 作业”层级下提供登录学员自己的作品视图。
