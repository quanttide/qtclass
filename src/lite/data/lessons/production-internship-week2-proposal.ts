import type { Lesson } from '../../src/models/lesson'

// 生产实习第 2 周课时。文字与步骤源自任务档案 proposal-qtclass-site.md、proposal-qtclass-lite.md（不改写，只换载体）
const lesson: Lesson = {
  name: 'production-internship-week2-proposal',
  course: '生产实习',
  title: '第二周：把卡住的地方提成 Issue',
  description: '第一周你只是用，这一周你要把用出来的问题变成一条能被受理的 Issue——课堂 Site 与 Lite 各一条。',
  status: 'published',
  kicker: '生产实习 · 第 2 周',
  phase: '四周 · 一个 Phase',
  lede: '仓库的账不是从「我有个想法」开始，是从一条被受理的提案开始。这一周一改都不改，只把问题说到维护者认下来为止。',
  steps: [
    {
      num: 1,
      title: '先提 Site 那条：仓里一条 Site Issue 都还没有',
      do: '打开 class.quanttide.com 走一遍：首页 → 课堂 → 任选一个班级详情 → 实践 → 返回，记下在哪一步看出问题或缺东西。',
      blocks: [
        {
          kind: 'note',
          label: '挑哪一种问题',
          lines: [
            '看不看得出这是给谁开的、价格和时间表讲清楚没有、想报名知道下一步点哪——落在这三件上的，都算。',
            '不收「建议优化体验」这类没根据的话：写清在哪一步、你想干什么、它没让你干成。',
          ],
        },
        {
          kind: 'note',
          label: '别碰已写明等定型的部分',
          lines: [
            '对照 src/site/ROADMAP.md 与 src/site/TODO.md：报名与询价的在线化、B/G 线索表单都还等着定型，别提。',
          ],
        },
      ],
    },
    {
      num: 2,
      title: '再提 Lite 那条：走完三个页签',
      do: '打开 lite.class.quanttide.com：理论页（课程主页）→ 实践页 → 反馈页 → 返回，记下卡点。',
      blocks: [
        {
          kind: 'note',
          label: '先避开的四类',
          lines: [
            '对照 src/lite/ROADMAP.md，这些已写明等契约，不提：登录、提交通道、任务列表、状态机投影、AI 即时判定。',
            '仓里 #1 在讨论数据模型、#2 已列了卡片骨架、列表间距、字号下限与无障碍适配——这些点不要再提一遍。',
          ],
        },
      ],
    },
    {
      num: 3,
      title: '查重：先看别人提过什么',
      do: '在 quanttide/qtclass 列出全部 Issue（含已关闭的 #3），说明你这条为什么不重复。',
      blocks: [
        {
          kind: 'note',
          label: '查重要留痕',
          lines: [
            'Issue 正文里写明你检索过的关键词、对照过的编号——包括已关闭的那些。',
            '没写查重过程的，维护者有权直接退回，不算受理。',
          ],
        },
      ],
    },
    {
      num: 4,
      title: '写成三件：现象、期望、验收',
      do: '在 quanttide/qtclass 开 Issue，标题带 scope 前缀（feat(site): / bug(site): / feat(lite): / bug(lite):）。',
      blocks: [
        {
          kind: 'note',
          label: '正文三件，各落到页面与步骤',
          lines: [
            '现象：在哪一步、看到什么',
            '期望：要改成什么',
            '验收：怎么判断改好了',
          ],
        },
        {
          kind: 'note',
          label: '一条只提一件事',
          lines: ['把三件事塞进一条，等于没提——评审时会被要求拆。'],
        },
      ],
    },
    {
      num: 5,
      title: '等受理：没人认就等于没提',
      do: '等维护者回复。明确认可，或加上 enhancement、good first issue 一类标签，才算受理。',
      blocks: [
        {
          kind: 'note',
          label: '受理的判据',
          lines: [
            '被标 duplicate、invalid、wontfix，或者直接关掉——都算没成，回去改范围再提。',
            '两周内没有回音，回 Issue 里问一句，不要另开一条。',
          ],
        },
      ],
    },
  ],
  tip: '这一周练的是把感觉变成问题：一个模糊的不满，落到具体页面、具体步骤、具体判据，才叫能给人看的提案。',
  foot: '先让问题被认下来，再谈改它',
}

export default lesson
