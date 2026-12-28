# Lite 整体框架（qtclass-lite 页面参考）

> 适用：`src/lite`（React 19 + react-router 7 + SWR；移动端优先，桌面居中最大宽 760px）。
> 本目录按**页面**拆分：本文件讲整体框架，每个一级页面一份文档（见文末文档索引）。接口字段见 [`../provider.md`](../provider.md)。

## 1. 主线

**选课 → 报名 → 跟着学 → 做出作品 → 作品被看见。**

底部三个 Tab 与两个作品页是这条线的五站，不是并列功能：

```
 课程 Tab          学习 Tab · 我的班         课时详情            学习 Tab · 学员作品
┌────────┐      ┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│ 逛课程  │  →   │ 看进度/继续学  │  →   │ 跟着课时做作品 │  →   │ 作品回流可玩  │
│ 报名    │      │ 标记学完      │      │ (产出)        │      │ (被看见)      │
└────────┘      └──────────────┘      └──────────────┘      └──────────────┘
```

- 「课程」负责**进来与报名**；「学习」承接**过程（我的班/课时进度）与结果（学员作品）**；「我的」负责身份与辅助。
- 学员作品不是学习 Tab 里又一个功能模块，而是把“课时产出 → 展示”补进主线闭环的最后一环。

## 2. 信息架构与页面层级

```
                      ┌──────────────────────────────┐
                      │    AppBar：量潮课堂 [登录/头像] │
                      └──────────────────────────────┘
                                    │
      ┌─────────────────────────────┼─────────────────────────────┐
      │      Tab 根页（显示 TabBar；压入页隐藏）                    │
 ┌──────────────┐           ┌──────────────┐          ┌──────────────┐
 │   课程 /       │           │   学习 /      │          │   我的 /      │
 │   Classroom   │           │   Learning    │          │   Mine       │
 └──────┬───────┘           └──────┬───────┘          └──────┬───────┘
        │                          │                         │
        ▼                          │                         ├─ /mine/profile   个人信息
 ┌──────────────┐                  │                         ├─ /mine/wallet    钱包
 │ /courses/:s  │                  │                         ├─ /mine/feedback  意见反馈
 │  课程主页     │                  │                         └─ /mine/faqs      常见问题
 └──────┬───────┘                  │
        │ 报名（写 enrollments）     │
        ▼                          ▼
 ┌──────────────┐        ┌────────────────────┐
 │ /lessons/:n  │        │ 学习 Tab 两段：      │
 │  课时详情     │◀───────│  ① 我的班（过程）    │
 └──────────────┘  继续学  │  ② 学员作品（结果）  │
                          └─────────┬──────────┘
                                    │ 查看全部
                                    ▼
                          ┌────────────────────┐
                          │ /learning/works     │  Gallery（作品集清单）
                          └─────────┬──────────┘
                                    │ 点作品卡
                                    ▼
                          ┌────────────────────┐
                          │ /learning/works/   │  Detail（作品体验页）
                          │  :learner/:work    │
                          └────────────────────┘
```

层级约定：

| 层级 | 页面 | 路由 | 底部 TabBar | 顶栏左侧 |
| :-- | :-- | :-- | :-- | :-- |
| Tab 根页 | 课程 | `/` | 显示 | 无（居中标题） |
| Tab 根页 | 学习 | `/learning` | 显示 | 无 |
| Tab 根页 | 我的 | `/mine` | 显示 | 无 |
| 一级压入页 | 课程主页 | `/courses/:slug` | 隐藏 | ← 返回 |
| 一级压入页 | 课时详情 | `/lessons/:name` | 隐藏 | ← 返回（深链回所属课程） |
| 一级压入页 | 作品 Gallery | `/learning/works` | 隐藏 | ← 返回 `/learning` |
| 一级压入页 | 作品 Detail | `/learning/works/:learnerSlug/:workSlug` | 隐藏 | ← 返回 Gallery |
| 二级压入页 | 个人信息/钱包/反馈/FAQ | `/mine/*` | 隐藏 | ← 返回 `/mine` |

- 根页/压入页由 `src/routes.ts` 的 `isTabPath(pathname)` 判定（只有三条 Tab 根路径返回 true）。
- 未知路径 `*` 重定向回课程页（`/`）。

## 3. 全局外壳

**AppBar（两个形态）**

```
Tab 根页                     压入页
┌──────────────────────────┐  ┌──────────────────────────┐
│ 量潮课堂         [登录/头像] │  │ [←]    量潮课堂     [头像] │
└──────────────────────────┘  └──────────────────────────┘
   无返回；标题居中             左返回：有历史 navigate(-1)；
                               深链直达 /lessons/:name 回所属课程主页，
                               其余回所属页签根页（/mine/* 回我的，其余回课程）
```

- 右身份条未登录显示「登录」、已登录显示昵称/用户名首字头像；两者**都只跳 `/mine`**，不在顶栏弹登录窗。

**TabBar（微信式）**

```
┌───────────────┬───────────────┬───────────────┐
│   课程（图标）   │   学习（图标）   │   我的（图标）   │   当前页高亮
└───────────────┴───────────────┴───────────────┘
```

- 三个 Tab 固定：**课程（开卷）/ 学习（圈内播放）/ 我的（人形）**；没有第四个 Tab。
- `TabBar` 只在 `isTabPath` 为真的三条根页渲染；压入页自动隐藏。

**ContentGate（内容闸门）**

- 课程/课时内容（`/content` 载荷，version 4）未就绪时，只挡内容区：`正在加载课程内容…`；外壳（AppBar/TabBar）始终保留，不白屏。
- 失败给「重新加载」；504 说“内容服务正在唤醒，稍后再试”；版本不兼容显示版本号不猜字段。
- 学员作品数据**不经过 ContentGate**，独立取数、独立降级（我的班与作品段互不拖累）。

## 4. 状态与降级总则

- 所有页面遵守：**加载有骨架/轻提示、失败可重试、空态有去向、绝不白屏**。
- 确定性错误（400/401/403/404）不重试，给回退/原始出处；瞬时错误（429/502/503/504 与网络错）由 `services/contentFetch.ts` 自动退避重试最多 3 次。
- 只读：lite 内不出现任何作品写操作（评论/点赞/提交），不持有学习云/Gitea 凭据。
- 进度与状态来自服务端；拿不到就说明“拿不到”，不伪造数字。

## 5. 共用组件与数据

| 组件/服务 | 位置 | 职责 |
| :-- | :-- | :-- |
| `AppBar` / `TabBar` / `ContentGate` | `components/` | 外壳与内容闸门 |
| `PortfolioCard` | `components/portfolio/PortfolioCard.tsx` | 作品卡：整卡可点，有 slug 走站内，无 slug 走外链 |
| `PortfolioFrame` | `components/portfolio/PortfolioFrame.tsx` | 作品渲染：html 沙箱 `srcDoc` / 图片 / 视频 / 回退与重试 |
| `portfolioFrameUtils.ts` | 同上 | `resolveContentUrl`、`fetchResolvedHtml`（开场跳转 ≤3 跳） |
| `portfolioRoutes.ts` | 同上 | 路由常量与 `portfolioDetailPath` |
| `services/portfolios.ts` | `services/` | 作品数据层（`Portfolio` 类型、`listPortfolios`/`getPortfolio`、双基址） |
| `services/contentFetch.ts` | 同上 | 幂等 GET 退避重试 + AbortSignal |

`PortfolioCard` 结构（真实视觉，ASCII）：

```
┌───────────────────────────────┐
│ 作品标题（最多 2 行）   [类型标签]│  类型：可互动/图片/视频/链接；dead=红「已失效」
│ 备注 note（最多 2 行，可选）     │
│ [班级 chip] [状态]             │
│ 查看作品 → / 前往原始出处 →      │  CTA 由 slug 是否齐全决定
└───────────────────────────────┘
```

## 6. 视觉与适配

- 复用 `src/index.css` 变量：`--ink/--ink-soft/--line/--bg/--card/--accent/--accent-soft/--accent-line/--red`；作品样式 `.portfolio*` 前缀在 `src/App.css`。
- 移动端（≤560px）：单列、chips 横滑、iframe `70dvh`；桌面（>560px）：卡片自适应多列（`minmax(220px,1fr)`）、iframe `min(72dvh,640px)`。
- 用 `dvh` 不用固定 `vh`，规避手机地址栏造成的底部裁切/多层滚动。
- 可访问性：卡片/外链 `aria-label` 含作品名，iframe `title`，视频 `aria-label`，图片 `alt`；可键盘聚焦（`:focus-visible`）。

## 7. 边界（不做）

- 不新增第四个底部 Tab；作品 = 学习 Tab 内结果段 + Gallery/Detail 两个压入页。
- 不在 lite 持有 Gitea/学习云 token，不做作品写操作。
- 不做登录学员专属「我的作品」（R3 账号对齐后进入 `v0.7.4`，仍走同一套 qtclass 稳定接口）。
- 不在前端复制/缓存作品源码或静态资源；内容按请求经 qtclass provider 集成层回源。

## 8. 文档索引

| 文档 | 页面 | 状态 |
| :-- | :-- | :-- |
| [learning.md](learning.md) | 学习 Tab `/learning`（我的班 + 学员作品分区） | 已上线（`lite/v0.7.3-alpha.3`） |
| [classroom.md](classroom.md) | 课程 Tab `/` | 已上线 |
| [mine.md](mine.md) | 我的 Tab `/mine`（及 profile/wallet/feedback/faqs） | 已上线 |
| [works.md](works.md) | 作品 Gallery `/learning/works` | 已上线（`lite/v0.7.3-alpha.3`） |
| [work-detail.md](work-detail.md) | 作品 Detail `/learning/works/:learnerSlug/:workSlug` | 已上线（`lite/v0.7.3-alpha.3`） |

> 读法：从本页看主线与层级 → 进具体页面看线框与状态 → 接口细节查 [`../provider.md`](../provider.md)。
