// 任务契约：与 qtcloud-crowd lite 结构一致——列表放摘要，详情放结构化章节，按字段渲染不落 Markdown。
// 差别有两处：本仓不带两把尺 tags，也不带类别——学员端只列具体任务，分类与方法归库存侧 qtcloud-crowd lite。
// 静态数据先行，页面只认本形状；provider v0.2 就绪后换数据源，页面不动
export interface TaskDetail {
  business: string
  status: string
  background: string
  content: string[]
  inputs: string[]
  deliverable: string
  acceptance: string[]
  notes: string[]
}

export interface Task {
  slug: string
  title: string
  // 列表页一行摘要
  description: string
  // 学员端五状态机（进度），与档案元数据的 status 是两回事
  status: TaskStatus
  // 详情页结构化内容：档案 data/profile/quanttide-tech/tasks/trial-*.md 的结构化副本
  detail: TaskDetail
}

export type TaskStatus = 'todo' | 'doing' | 'submitted' | 'returned' | 'passed'

export const TASK_STATUSES: { key: TaskStatus; label: string }[] = [
  { key: 'todo', label: '待做' },
  { key: 'doing', label: '进行' },
  { key: 'submitted', label: '已交' },
  { key: 'returned', label: '退回' },
  { key: 'passed', label: '通过' },
]

export function statusLabel(status: TaskStatus): string {
  return TASK_STATUSES.find((item) => item.key === status)?.label ?? status
}

// 试用任务载荷：与库存侧 qtcloud-crowd lite 同源（档案 data/profile/quanttide-tech/tasks/trial-*.md），
// 正文不改写只换载体；换对象不换方法，方法细则在档案的类别模板里
const trial = (
  slug: string,
  title: string,
  description: string,
  business: string,
  url: string,
  materials: string,
  path: string,
): Task => ({
  slug,
  title,
  description,
  status: 'todo',
  detail: {
    business,
    status: '待认领',
    background: `${business} Lite（${url}）已上线公测。请试用它，帮我们发现它有什么用。`,
    content: [
      `照主路径走一遍（${path}），记下每一步做了什么、在哪卡住；`,
      '三类问题分开记：打不开、走不通、说不清（看不出给谁用、能干嘛）；',
      '回答三问：我拿它干成了什么？有没有我没料到有用的地方？我还想让它替我干什么？',
    ],
    inputs: [
      `站点地址：${url}（公开可访问，无需后台账号）`,
      `对照材料：${materials}`,
      '自理：截图工具、浏览器窄屏调试',
    ],
    deliverable: '一份试用记录（Markdown），含走查路径、卡点清单、发现清单。',
    acceptance: [
      '走查路径完整，卡点落到具体步骤',
      '三类问题分开记，没有混在一起',
      '每条发现落到具体场景（我本来想做 X，它做到了 / 没做到 Y）',
    ],
    notes: [
      '发现比打分值钱：我们想知道它对你有什么用，不是它能得几分。',
      '每条判断落到具体场景，不收「体验流畅」「设计美观」这类无据表述。',
    ],
  },
})

// 静态任务数据：四本试用 + 两本贡献 + 两本提案，正文与档案 data/profile/quanttide-tech/tasks/ 同源
export const CURRENT_TASKS: Task[] = [
  trial(
    'trial-qtdata-lite',
    '测评量潮数据 Lite',
    '试用 lite.data.cloud.quanttide.com，帮我们发现它有什么用。',
    '量潮数据',
    'lite.data.cloud.quanttide.com',
    '仓内 README 与 CHANGELOG',
    '首页 → 数据功能页 → 返回',
  ),
  trial(
    'trial-qtclass-lite',
    '测评量潮课堂 Lite',
    '试用 lite.class.quanttide.com，帮我们发现它有什么用。',
    '量潮课堂',
    'lite.class.quanttide.com',
    '课程三页签结构与仓内 README',
    '首页 → 课程主页 → 课时页 → 返回',
  ),
  trial(
    'trial-qtcloud-lite',
    '测评量潮云 Lite',
    '试用 lite.cloud.quanttide.com，帮我们发现它有什么用。',
    '量潮云',
    'lite.cloud.quanttide.com',
    '功能列表与仓内 README',
    '首页 → 功能详情 → 返回',
  ),
  trial(
    'trial-qtconsult-lite',
    '测评量潮咨询 Lite',
    '试用 lite.consult.cloud.quanttide.com，帮我们发现它有什么用。',
    '量潮咨询',
    'lite.consult.cloud.quanttide.com',
    '咨询方案清单与仓内 README',
    '首页 → 方案详情 → 返回',
  ),
  {
    slug: 'contribution-qtclass-site',
    title: '给量潮课堂 Site 提一个 PR',
    description: '在 qtclass 仓一条已受理的 Site Issue 上开 PR、过评审、合进主分支，拿到带你署名的 commit。',
    status: 'todo',
    detail: {
      business: '量潮课堂',
      status: '待认领',
      background:
        'Site（class.quanttide.com）是招生门面，代码在 quanttide/qtclass 的 src/site。仓里现在还没有一条 Site 的 Issue——这条线从「用」到「提」都还没走通，改代码这一步自然也没人走过。本单接在提案后面：起点是一条已被受理的 Site Issue，终点是一个带本人署名、已合进主分支的 commit。Site 与 Lite 是两套页面两套测试，别拿 Lite 的经验直接套。',
      content: [
        '承接一条已受理的 Site Issue：先按提案那一本在 Site 上走一遍、提一条 Issue 并拿到受理（维护者回复认可，或加上 enhancement、good first issue 一类标签）；在 Issue 里回帖写清你要改的范围与完成判据，写得含糊就继续问，不先动手。',
        '开 PR：从 main 切分支，只改 src/site 下与 Issue 相关的文件，PR 标题带 Issue 号，描述写清改了什么、动了哪些路径、怎么自测；一次只做一件事。',
        '过评审：评审意见在同一个 PR 内改完再合，不另开新 PR；本地在 src/site 里先跑过 npx tsc --noEmit、npx eslint .、npm test，与 CI 一致。',
        '合入并留痕：PR 合并后在 Issue 里回帖合并后的 commit 号，并把 Issue 关闭。',
      ],
      inputs: [
        '站点：class.quanttide.com（公开可访问，无需账号）',
        '仓库：github.com/quanttide/qtclass，代码在 src/site，验收脚本在 src/site/package.json',
        '对照材料：src/site/ROADMAP.md、src/site/TODO.md、src/site/CHANGELOG.md',
        '自理：GitHub 账号，提交署名与任务认领的账号一致',
      ],
      deliverable: '一条被关闭的 Site Issue、一个已合并的 PR、一个带你署名的 commit 号。三者缺一不算完成。',
      acceptance: [
        '起点是一条已被受理的 Site Issue，不是自说自话开的票',
        'PR 标题带 Issue 号，描述写清改动范围、动了哪些路径与自测方式',
        '改动只落在 src/site 下 Issue 范围内，没有顺手改 Lite 或课时数据',
        '改动带来或更新了对应测试，npm test 在 src/site 里跑过',
        '评审意见在同一个 PR 内改完，PR 经评审合并（不是自己合自己）',
        '合并后的 Issue 里有 commit 号回帖、且已关闭；commit 署名是本人账号',
      ],
      notes: [
        'Issue 没受理就动手是抢跑；只提 PR 不指 Issue 是无据；合了但 commit 上没有你的名字是没成。',
        '不代别人提交，也不要在一个 PR 里塞多件事。',
        'Site 是对外门面，改文案与改结构都算改动：涉及招生口径、价格、报名方式的措辞，先回 Issue 里确认，不在 PR 里自行定稿。',
      ],
    },
  },
  {
    slug: 'contribution-qtclass-lite',
    title: '给量潮课堂 Lite 提一个 PR',
    description: '在 qtclass 仓一条已受理的 Issue 上开 PR、过评审、合进主分支，拿到带你署名的 commit。',
    status: 'todo',
    detail: {
      business: '量潮课堂',
      status: '待认领',
      background:
        '提案那一段只到 Issue 被受理为止：账号里留下一条被维护者认了的问题，没有改动，没有 commit。本单接着走后半段——在受理的那条 Issue 上改代码，过评审，合进主分支，让 commit 上出现你的名字。第一次合入之后这一段就算走通，之后的单按其他类别发。',
      content: [
        '承接一条已受理的 Issue：从 quanttide/qtclass 现有已受理的 #1（数据模型讨论）、#2（lite UI 细节）里挑一条，先在 Issue 里回帖写清你要改的范围与完成判据；写得含糊就继续在 Issue 里问，不先动手。',
        '开 PR：从 main 切分支，PR 标题带 Issue 号，描述写清改了什么、动了哪些路径、怎么自测；一次只做一件事，范围外的文件不动。',
        '过评审：评审意见在同一个 PR 内改完再合，不另开新 PR；本地先跑过 npx tsc --noEmit、npx eslint .、npm test，与 CI 一致。',
        '合入并留痕：PR 合并后在 Issue 里回帖合并后的 commit 号，并把 Issue 关闭。',
      ],
      inputs: [
        '仓库：github.com/quanttide/qtclass（已受理的 Issue：#1、#2）',
        '本地：Node 20 以上，npm ci 装依赖',
        '对照材料：src/lite/ROADMAP.md、src/lite/CHANGELOG.md',
        '自理：GitHub 账号，提交署名与任务认领的账号一致',
      ],
      deliverable: '一条被关闭的 Issue、一个已合并的 PR、一个带你署名的 commit 号。三者缺一不算完成。',
      acceptance: [
        'PR 标题带 Issue 号，描述写清改动范围、动了哪些路径与自测方式',
        '改动只落在 Issue 范围内，没有顺手动其他路径',
        '评审意见在同一个 PR 内改完，PR 经评审合并（不是自己合自己）',
        '合并后的 Issue 里有 commit 号回帖，且 Issue 已关闭',
        'commit 署名是本人 GitHub 账号，与任务认领时的账号一致',
      ],
      notes: [
        'Issue 没受理就动手是抢跑；只提 PR 不指 Issue 是无据；合了但 commit 上没有你的名字是没成。',
        '不代别人提交，也不要在一个 PR 里塞多件事。',
        '改动范围以 Issue 里确认过的为准；想扩大范围，先回 Issue 里说，改完一轮再动。',
      ],
    },
  },
  {
    slug: 'proposal-qtclass-site',
    title: '给量潮课堂 Site 提一个 Issue',
    description: '走一遍 class.quanttide.com，在 qtclass 仓提一个不重复的 Issue 并拿到受理。',
    status: 'todo',
    detail: {
      business: '量潮课堂',
      status: '待认领',
      background:
        '量潮课堂 Site（class.quanttide.com）是招生门面，v0.2.0 已上线：首页、课堂页三个班招生卡片、班级详情、实践页介绍。但 quanttide/qtclass 仓里目前没有一条 Site 的 Issue——这条线还没有人从「用」走到「提」。本单只做第一段：以用户身份提一个 Issue，并被维护者受理。',
      content: [
        '打开 class.quanttide.com 走一遍：首页 → 课堂 /classroom → 任选一个班级详情 → 实践 /practice → 返回，记下在哪一步看出问题或缺东西。',
        '在 quanttide/qtclass 开一个 Issue，标题带 scope 前缀（feat(site): 或 bug(site):），正文写清三件：现象（在哪一步、看到什么）、期望（要改成什么）、验收（怎么判断改好了）。',
        '去重：先列出仓里全部 Issue（含已关闭的 #3），说明为什么不重复；再对照 src/site/ROADMAP.md 与 src/site/TODO.md，不提已写明等定型的部分（报名与询价在线化、B/G 线索表单）。',
      ],
      inputs: [
        '站点：class.quanttide.com（公开可访问，无需账号）',
        '仓库：github.com/quanttide/qtclass',
        '对照材料：src/site/ROADMAP.md、src/site/TODO.md、仓内全部 Issue 列表',
        '自理：浏览器与截图工具',
      ],
      deliverable: '一个 Issue 链接，开在 quanttide/qtclass，且已被维护者受理。',
      acceptance: [
        'Issue 开在 quanttide/qtclass，标题带 (site) scope 前缀',
        '正文含三件：现象、期望、验收，各自落到具体页面与步骤',
        '写明检索过的关键词与对照过的已有 Issue 编号（含已关闭的），据此说明不重复',
        '维护者明确回复认可，或加上 enhancement、good first issue 一类标签',
        '未被标记 duplicate、invalid、wontfix，且未被关闭',
      ],
      notes: [
        '一条 Issue 只提一件事；把三件事写进一条等于没提。',
        '不提已写明等定型的：报名与询价的在线化、B/G 线索表单。',
        '收「我在哪一步想干什么、它没让我干成」，不收「建议优化体验」这类无据表述。',
        '本单只到 Issue 被受理为止；开 PR 与合并后拿到 commit 是「从用户到贡献者」那一段。',
      ],
    },
  },
  {
    slug: 'proposal-qtclass-lite',
    title: '给量潮课堂 Lite 提一个 Issue',
    description: '走一遍 lite.class.quanttide.com，在 qtclass 仓提一个不重复的 Issue 并拿到受理。',
    status: 'todo',
    detail: {
      business: '量潮课堂',
      status: '待认领',
      background:
        '量潮课堂 Lite（lite.class.quanttide.com）是学员面，现在处在静态探针阶段：实践侧货架已清空，19 篇旧任务书下线后待回填，课堂侧 v0.3.5 已发布。仓里已有两条 Lite 的 Issue（#1 数据模型讨论、#2 UI 细节），说明这条线已经开始收账，但还缺从「用」这边提出来的问题。本单只做第一段：以用户身份提一个 Issue，并被维护者受理。',
      content: [
        '打开 lite.class.quanttide.com 走一遍：理论页（四段课程主页）→ 实践页 → 反馈页 → 返回，记下在哪一步看出问题或缺东西。',
        '在 quanttide/qtclass 开一个 Issue，标题带 scope 前缀（feat(lite): 或 bug(lite):），正文写清三件：现象（在哪一步、看到什么）、期望（要改成什么）、验收（怎么判断改好了）。',
        '去重：先列出仓里全部 Issue（含已关闭的 #3），说明为什么不重复。特别注意 #1 已在讨论数据模型，#2 已列了卡片骨架、列表间距、字号下限与无障碍适配三处，这些点不要再提一遍。',
        '对照 src/lite/ROADMAP.md，不提已写明等契约的部分：登录、提交通道、任务列表、状态机投影、AI 即时判定。',
      ],
      inputs: [
        '站点：lite.class.quanttide.com（公开可访问，无需账号）',
        '仓库：github.com/quanttide/qtclass',
        '对照材料：src/lite/ROADMAP.md、仓内全部 Issue 列表',
        '自理：浏览器、截图工具、窄屏与 200% 字体放大的走查',
      ],
      deliverable: '一个 Issue 链接，开在 quanttide/qtclass，且已被维护者受理。',
      acceptance: [
        'Issue 开在 quanttide/qtclass，标题带 (lite) scope 前缀',
        '正文含三件：现象、期望、验收，各自落到具体页面与步骤',
        '写明检索过的关键词与对照过的已有 Issue 编号（含已关闭的），并说明与 #1、#2 已列内容不重合',
        '维护者明确回复认可，或加上 enhancement、good first issue 一类标签',
        '未被标记 duplicate、invalid、wontfix，且未被关闭',
      ],
      notes: [
        '一条 Issue 只提一件事；把三件事写进一条等于没提。',
        '货架清空是当前现状，不是 bug——「实践页没任务可做」不算问题，别提。',
        '收「我在哪一步想干什么、它没让我干成」，不收「建议优化体验」这类无据表述。',
        '本单只到 Issue 被受理为止；开 PR 与合并后拿到 commit 是「从用户到贡献者」那一段。',
      ],
    },
  },
]
