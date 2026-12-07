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
      '学完你能把任何一段文字变成能给别人看的画面，也学会借外人的反应发现自己作品里的问题：哪一格没讲清，不必等别人替你说。',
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
      '学完你能在手上没有内部数据的情况下，用公开信息给一门生意估出数，并把判断讲成别人能当场追问的结论。',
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
      '学完你能用日常的话把想法做成能用的东西，也学会替使用者收拾清楚：别人打开就知道怎么用，不必你在旁边讲。',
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
      '学完你能把手里零散的素材写成能立住的故事，也有一套不靠自己感觉的验收办法：先让一个不知道来路的人挑毛病，再按真人都卡住的地方改。',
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
      '学完你能在真实协作里走完一条完整的回路：把用出来的问题提成提案、改到合入、再拿外面人的反馈收口。换个产品，这套办法照样能用。',
    modules: ['测评与记录', '提案', '贡献', '外部反馈'],
    online: true,
  },
]

export function getCourse(slug: string): Course | undefined {
  return courses.find((item) => item.slug === slug)
}
