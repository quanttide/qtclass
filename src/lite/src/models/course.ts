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
    audience: '想把一段文字画出来、第一次用 AI 生图的成员',
    summary:
      '完整做一部漫画：把小说视觉化改写、排 4 页 10 格分镜、一页一页磨出关键格，出完再让 AI 遮字自检、把替画面讲故事的文字精简掉，最后保存发布——先走通整条产线；再回头磨一张关键格；然后拿给三位身份不同的读者看，只问三问、记原话、取交集改一轮重发。阶段 2 反过来自己从头讲：用四格把「展示而非告知」讲完，再从一个情绪发散出十种画法收成一篇；章末再交一轮外检——三位没看过的人各讲一遍，讲出几种就是这一章的分数。',
    modules: ['视觉化改写', '分镜脚本', '逐格制作', '文字瘦身', '保存发布', '读者反馈', '展示而非告知', '情绪发散', '章末外检'],
    online: true,
  },
  {
    name: 'AI办公',
    slug: 'vibe-working',
    track: '通识',
    level: '入门',
    audience: '想学会站在总裁位置上看市场、判断这笔钱该不该花的成员',
    summary:
      '编程课让它好玩，办公课让它挣钱。学生一进门就是总裁，五课只回答一件事：已经有人玩的东西怎么换成钱。先扒同类小游戏的广告怎么放、再定广告换什么奖励；然后只用公开信号反推日活三档——评价率自己算，不用行业平均；接着出改动建议并算出三档收益区间，最坏那档写在第一屏；最后讲给真人听，让他问你这数怎么来的。全程零内部数据。',
    modules: ['扒同类', '奖励设计', '反推日活', '算区间', '讲给真人'],
    online: true,
  },
  {
    name: 'AI编程',
    slug: 'vibe-coding',
    track: '通识',
    level: '入门',
    audience: '想用 AI 把想法做成作品、不用写代码的成员',
    summary:
      '同一个游戏做四遍：做出来、改起来、创出来、推出去。每一步只用一句话指挥 AI，最后都做一次「一屏一件事」的整理——做出能发给朋友玩、打开就知道从哪开始的上线作品。',
    modules: ['照着做', '换个壳', '自己设计', '拿出去'],
    online: true,
  },
  {
    name: 'AI写作',
    slug: 'vibe-writing',
    track: '通识',
    level: '入门',
    audience: '想把脑子里的故事写成短篇、又不确定自己写得好不好的成员',
    summary:
      '三个故事，同一套方法：先把一个底层营生和一个高位身份缝成一句话，再按雪花写作法扩成一段；然后换个壳长出第二个故事，在别人给的约束卡里生出第三个。接着做两次复核——先换一个完全不同的模型、在零上下文下盲评，评论发回原模型照改直到收敛；再交给三位真人读者，取三人的交集改一轮，公开发出去。',
    modules: ['缝元素', '换壳', '约束卡', '盲评', '给真人读'],
    online: true,
  },
  {
    name: '生产实习',
    slug: 'production-internship',
    track: '职业',
    level: '实训',
    audience: '大四——拿企业真实课题当毕业论文、结课要拿短期实习证明的学员',
    summary:
      '企业的毕业论文：四周合成一个 Phase，一周一类任务，前一周的产物是后一周的起点——第一周测评四个业务线 Lite，第二周把卡点提成 Issue，第三周在受理的 Issue 上开出带署名的 commit，第四周找陌生人替我们走一遍收原话。第一周四个测评是必做任务，做完一个交一份，走飞书在线表单，截止每周日晚 20:00 前（可延后 2–3 天，不扣分），按优秀／良好／合格／不合格四级评分。结课按积分结算，由实训基地出证明。',
    modules: ['测评与记录', '提案', '贡献', '外部反馈'],
    online: true,
  },
]

export function getCourse(slug: string): Course | undefined {
  return courses.find((item) => item.slug === slug)
}
