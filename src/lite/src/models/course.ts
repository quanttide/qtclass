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
      '完整做一部漫画：把小说视觉化改写、排 4 页 10 格分镜、一页一页磨出关键格，出完再让 AI 遮字自检、把替画面讲故事的文字精简掉，最后保存发布——先走通整条产线。',
    modules: ['视觉化改写', '分镜脚本', '逐格制作', '文字瘦身', '保存发布'],
    online: true,
  },
  {
    name: 'AI办公',
    slug: 'vibe-working',
    track: '通识',
    level: '入门',
    audience: '想让 AI 替自己跑公开网站、拿现状报告的成员',
    summary:
      '当一回总裁：发一句话让 AI 去公开网站采集部门现状，交一份能逐条核对的报告——查不到的它得老实写查不到，不许编。',
    modules: ['一句话指令', 'AI 采集', '现状报告', '验收核对'],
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
      '企业的毕业论文：在真实生产环境里做完课题再结课。开班四周，第一周必做四份业务线测评——数据、课堂、云、咨询的 Lite 各试用一遍并交记录；后三周进项目复现与规范项目参与。结课按积分结算，由实训基地出证明。',
    modules: ['业务线测评', '试用记录', '项目复现', '结课积分'],
    online: true,
  },
]

export function getCourse(slug: string): Course | undefined {
  return courses.find((item) => item.slug === slug)
}
