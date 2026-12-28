# 学员作品 Detail `/learning/works/:learnerSlug/:workSlug`（压入页）

> 主线位置：**页内直接玩/看作品**——主线“被看见”的落点。
> 所属：压入页（隐藏 TabBar；顶栏 ← 返回 Gallery；深链直达时 ← 回 `/learning/works`）。
> 状态：**已上线**（`lite/v0.7.3-alpha.3`，页面 `pages/PortfolioDetail.tsx`）；渲染器 `components/portfolio/PortfolioFrame.tsx`（alpha.2）。

## 1. 线框：HTML 互动作品

```
┌──────────────────────────────────────────────┐
│ [←]  连连看 ONET                     [头像]    │  ← AppBar 压入态
├──────────────────────────────────────────────┤
│ 连连看 ONET · 量潮 2.0                         │
│ AI编程班 · 已完成                    [可互动]  │
│                                               │
│ ┌──────────────────────────────────────────┐ │
│ │ ┌──────────────────────────────────────┐ │ │
│ │ │                                      │ │ │
│ │ │      沙箱 iframe（srcDoc 渲染）        │ │ │  ← 高度 min(72dvh,640px)
│ │ │      作品真实可玩：Canvas/DOM/脚本     │ │ │     手机 70dvh、最小 320px
│ │ │                                      │ │ │
│ │ └──────────────────────────────────────┘ │ │
│ └──────────────────────────────────────────┘ │
│ 作品说明：三关可玩，含计分与关卡（note，可选）   │
│                                               │
│ 学员：李婕菡 · 班级：AI编程班                  │
│ 〔↗ 原始出处〕  〔重新加载〕                   │
└──────────────────────────────────────────────┘
```

## 2. 渲染规则（`PortfolioFrame.tsx` 已实现）

- 取 `hostedUrl` 文本 → 解析开场页 `location.href='x.html'` / meta refresh 最多跟随 3 跳 → 注入 `<base href=最终目录>` → 沙箱 `iframe srcDoc`。
- 沙箱属性：`allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-downloads allow-popups`；`allow="fullscreen; autoplay"`；`loading=lazy`；iframe 有 `title`。
- 不直接顶层导航 FC 内容地址（默认域名对顶层 HTML 响应 `Content-Disposition: attachment`），走 fetch+srcdoc 绕开。
- fetch 到最终内容前先用 `resolveContentUrl` 把相对路径解析到 qtclass provider 基址；绝对/blob/data URL 原样。

### 图片 / 视频

```
   图片（contentKind=image）                 视频（contentKind=video）
┌────────────────────────────┐      ┌────────────────────────────┐
│                            │      │  ▶ ───────●──────── 02:13   │
│      <img> blob URL         │      │       <video controls>      │
│   object-fit: contain       │      │   fetch→blob，可播放/全屏    │
│   max-height: 78dvh         │      │   max-height: 72dvh         │
└────────────────────────────┘      └────────────────────────────┘
```

- fetch → blob → `URL.createObjectURL`，卸载时 `revokeObjectURL`；视频带 `controls`、`playsInline`。

## 3. 异常形态（不白屏）

```
加载中                    内容失败/死链
┌──────────────────┐    ┌────────────────────────────┐
│ 加载作品内容…      │    │ 作品内容加载失败（HTTP 502）  │
│ （轻提示，非整屏） │    │ [重新加载]  [打开原始出处 →]  │
└──────────────────┘    └────────────────────────────┘

无托管地址（普通）         已标记 dead
┌────────────────────────────────────────────┐
│ 该作品暂未接入课堂内容服务，请前往原始出处查看。 │
│ [ 打开原始出处 → ]                           │
└────────────────────────────────────────────┘
```

- 502/503/504/429/网络错误由 `services/contentFetch.ts` 自动退避重试 3 次；404/403 等确定性错误立即显示回退。
- 「重新加载」通过递增 `key` 重挂载帧，触发全新加载。
- 顶栏 ←：有浏览历史 `navigate(-1)` 回 Gallery；深链直达回 `/learning/works`。

## 4. 数据

- 页面取数：`getPortfolio(learnerSlug, workSlug)`（qtclass 稳定接口 `GET /learners/{learnerSlug}/portfolios/{workSlug}`，字段见 [`../provider.md`](../provider.md)）。
- 页面用到的 `Portfolio` 字段：`title/note/className/state/contentKind/linkStatus/hostedUrl/url/learnerName/learnerSlug/slug`。
- 取不到档案（404）：整页空态“作品不存在或已下架”，附回 Gallery 的入口。

## 5. 边界

- 不做作品内交互数据的回写（分数/评论/点赞不传到服务端）；iframe 内脚本只在沙箱内跑。
- 不在 Detail 放筛选/列表（归 Gallery）；不内嵌本站其他页面（只渲染该作品内容）。
- 不在 lite 持任何凭据或直连 Gitea/学习云；内容一律经 qtclass provider 集成层回源。
