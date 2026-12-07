import type { Lesson } from '../../src/models/lesson'

// AI编程第 1 课。文字与步骤源自教程仓
// assets/tutorials/vibe-coding/docs/intro/hello-world.html（内容不改写，只换载体）
const lesson: Lesson = {
  name: 'hello-world',
  course: 'AI编程',
  title: '做出你的第一个游戏',
  description: '照着六步做出并上线你的第一个游戏，全程不用写代码。',
  status: 'published',
  kicker: 'AI编程 · 第 1 课',
  phase: 'Phase 1',
  lede: '不用懂代码，照着做就行。你要交的只有一个东西：一个自己的网址，点开能玩。',
  steps: [
    {
      num: 1,
      title: '打开 WorkBuddy',
      do: '在手机上打开 WorkBuddy App',
      blocks: [
        {
          kind: 'note',
          label: '先看清这一课要你干什么',
          lines: [
            '照着那个网页做一个一模一样的，上线成你自己的网址。',
            '不用懂代码，也不用改任何东西——先照抄，做出一个能点开玩的。',
            '最后你会拿到一个链接，那就是你的第一个作品。',
          ],
        },
        {
          kind: 'note',
          label: '做完你会看到',
          lines: ['屏幕下方有一个输入对话框，可以打字、也可以粘贴。'],
        },
      ],
    },
    {
      num: 2,
      title: '复制这句话，粘贴进去',
      do: '点下面的按钮复制，然后粘贴到输入框。不用手打。',
      blocks: [
        {
          kind: 'copy',
          label: '点按钮一键复制',
          text: 'tycoon.game.quanttide.com 照着这个做一遍并且上线',
        },
        {
          kind: 'note',
          label: '做完你会看到',
          lines: [
            '输入框里出现这一行字：',
            'tycoon.game.quanttide.com 照着这个做一遍并且上线',
          ],
        },
      ],
    },
    {
      num: 3,
      title: '按回车，等它跑完',
      do: '发送后不用管，它会自己干活。大约等一两分钟。',
      blocks: [
        {
          kind: 'code',
          label: '做完你会看到',
          lines: [
            { tone: 'run', text: '› 正在读取这个网页…' },
            { tone: 'run', text: '› 正在照着做游戏…' },
            { tone: 'run', text: '› 正在上线…' },
            { tone: 'ok', text: '✓ 完成！给你一个游戏链接' },
          ],
        },
      ],
    },
    {
      num: 4,
      title: '复制生成的链接',
      do: '把那串链接完整复制下来，别漏了后面那一截。',
      blocks: [
        {
          kind: 'link',
          label: '做完你会看到（链接长这样）',
          url: 'https://xxxx.app.workbuddy.host/?sharecode=XXXXXXXX',
          tip: '?sharecode= 后面那串一定要带上，不然打不开',
        },
      ],
    },
    {
      num: 5,
      title: '发给朋友，玩两局',
      do: '把链接发到群里，点开就能玩。这就是你的 Hello World。',
      blocks: [
        {
          kind: 'image',
          label: '做完你会看到（游戏首页）',
          src: '/lessons/hello-world/game-preview.png',
          alt: '串串摊游戏首页对照图',
          tip: '看到这个夜市摊页面，点「开张！」就能玩了',
        },
      ],
    },
    {
      num: 6,
      title: '整理设计：一屏一件事',
      do: '游戏能做能玩，但一屏里塞着标题、规则、按钮、排行榜——第一眼不知道该点哪儿。这一步不添功能，只把界面重排一遍。',
      blocks: [
        {
          kind: 'copy',
          label: '点按钮一键复制，发给 AI',
          text: `这个页面一屏塞了太多信息。按「渐进式披露」重排：像拍电影一样，把用户从进入到玩起来的路分成有先后的几幕，每一幕只讲一件事、只留一个主要按钮；上一幕没完成，下一幕的内容不出现。第一屏只允许出现「游戏名 + 一句话说明 + 一个开始按钮」。不加新功能，只重排已有内容。`,
        },
        {
          kind: 'note',
          label: '做完对一遍四条',
          lines: [
            '手机打开第一屏，只看到游戏名、一句话说明、一个开始按钮，没有并排的多个面板',
            '点一下只前进一幕，任何时候屏幕上只有一个主要按钮',
            '不滚动就能看到当前这一幕的主按钮',
            '玩法和点击之前完全一样——只换了出场顺序',
          ],
        },
        {
          kind: 'note',
          label: 'AI 常跑偏，补一句就行',
          lines: [
            '把内容做成 tab，一屏照样挤 → 补一句「一个屏幕只允许出现一个主要按钮」',
            '顺手加了新功能 → 补一句「不加任何新功能，只重排」',
            '打开先弹规则/设置 → 补一句「打开就一件事：开始」',
          ],
        },
      ],
    },
  ],
  tip: '想改就再说一句话。比如“把标题改成我的名字，重新上线”，不满意就再说，直到满意为止。',
  foot: '做出来，就是胜利 · 先做起来，别管为什么',
}

export default lesson
