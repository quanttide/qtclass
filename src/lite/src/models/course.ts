// 课程清单：课堂页卡片与课程主页共用的唯一来源
// 这里放正在开的课：通识三门（大一）+ 生产实习（大四职业类，实训）。全量清单（含未开的领域课程）在 qtcloud-course 的 src/lite
export interface Course {
  name: string
  // 路由用的英文短名，与中文课名解耦
  slug: string
  track: string
  level: string
  audience: string
  summary: string
  modules: string[]
  online: boolean
}

export const courses: Course[] = [
  {
    name: 'AI创意',
    slug: 'vibe-creating',
    track: '通识',
    level: '入门',
    audience: '想把一段小说画成漫画的人',
    summary:
      '把一段小说画成漫画，并且敢拿给不认识的人看。前几节照着走完一遍完整产线：四页十格、分镜自己排、关键格反复磨，画完把替画面说话的字全删掉。后几节反过来，从自己的一件小事或一个情绪出发，从头讲一个故事。每一版都要送给三个不熟的人看过，按他们卡住的地方改过，才算做完。',
    modules: ['视觉化改写', '分镜脚本', '逐格制作', '文字瘦身', '保存发布', '读者反馈', '展示而非告知', '情绪发散', '章末外检'],
    online: true,
  },
  {
    name: 'AI办公',
    slug: 'vibe-working',
    track: '通识',
    level: '入门',
    audience: '想自己判断一个小游戏能不能挣钱的人',
    summary:
      '不给后台数据，只用公开能看到的东西，判断一个已经有人玩的小游戏值不值得投钱。五节下来你要能报出一个数：一天多少人在玩、改完能多挣多少、最坏亏到哪。报完还得当面讲给一个真人听，让他追问你这数是怎么来的。',
    modules: ['扒同类', '奖励设计', '反推日活', '算区间', '讲给真人'],
    online: true,
  },
  {
    name: 'AI编程',
    slug: 'vibe-coding',
    track: '通识',
    level: '入门',
    audience: '不会写代码、想把想法做成能玩的东西的人',
    summary:
      '不写代码。一句一句跟 AI 说要什么，把一个小游戏做出来，换个样子再做一遍，最后自己从零设计一个，做到能发给朋友玩。每做完一遍整理屏幕：一屏只放一件事，别人打开就知道从哪开始。',
    modules: ['照着做', '换个壳', '自己设计', '拿出去'],
    online: true,
  },
  {
    name: 'AI写作',
    slug: 'vibe-writing',
    track: '通识',
    level: '入门',
    audience: '手里有素材、想把它们写成短篇的人',
    summary:
      '写三个短篇。第一个把手里零散的素材拼成一个能立住的故事，第二个换个壳再写一遍，第三个在别人给的限制里写。写完不许自己说好：先让另一个大模型在什么都不知道的情况下挑毛病，改到它挑不出来；再给三个真人读者，按他们共同提到的地方改一轮，然后发出去。',
    modules: ['缝元素', '换壳', '约束卡', '盲评', '给真人读'],
    online: true,
  },
  {
    name: '生产实习',
    slug: 'production-internship',
    track: '职业',
    level: '实训',
    audience: '拿企业真实课题当毕业论文的大四学员',
    summary:
      '四周，一周交一件东西。第一周把数据、课堂、云、咨询四个业务线的 Lite 各用一遍，写下卡在哪；第二周把这些问题提成 Issue，等维护者认下来；第三周在认下来的 Issue 上改代码，PR 合进主分支，commit 上得有你的名字；第四周找外面的人来用，记他们怎么说，数几个人卡在同一处。作业每周日晚八点前交，能晚两三天，不扣分。结课按积分结算，实训基地出证明。',
    modules: ['测评与记录', '提案', '贡献', '外部反馈'],
    online: true,
  },
]

export function getCourse(slug: string): Course | undefined {
  return courses.find((item) => item.slug === slug)
}
