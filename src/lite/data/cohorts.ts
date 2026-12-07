import type { Cohort } from '../src/models/cohort'

// 班级载荷：加一个班 = 加一条记录再发版（lite/v0.x.y）
// 现状：AI办公、AI编程、AI创意均招生中（AI教学已下线）；生产实习首期 11 月 30 日开班，进行中
// 班级分组信息（组织与晋升、结课与证明、交作业）属学习管理，先在课堂侧试组织方式，再分解到课程云、学习云
// 限额与窗口只有 AI编程有事实（宣传册社会招生页），AI创意暂缺；AI办公只开班不写限额，不编
// 开班日期：AI创意 11 月 25 日、AI办公 11 月 27 日；AI编程未给，不编
export const cohorts: Cohort[] = [
  {
    id: 'ai-programming-1',
    course: 'AI编程',
    name: '首期',
    status: 'recruiting',
    quota: '免费 3~5 名',
    window: '免费班 11 月 23 日起开放',
    apply: '按第 1 课交成品：自己上线的游戏网址，附一段制作说明（怎么做出来的、卡在哪一步）',
    signup: { label: '发邮件报名', href: 'mailto:class@quanttide.cn' },
  },
  {
    id: 'ai-creative-1',
    course: 'AI创意',
    name: '首期',
    status: 'recruiting',
    start: '11 月 25 日',
    apply: '按第 1 课交成品：你生成的第一张图，附一段制作说明（怎么做出来的、卡在哪一步）',
    signup: { label: '发邮件报名', href: 'mailto:class@quanttide.cn' },
  },
  {
    id: 'ai-office-1',
    course: 'AI办公',
    name: '首期',
    status: 'recruiting',
    start: '11 月 27 日',
    signup: { label: '发邮件报名', href: 'mailto:class@quanttide.cn' },
  },
  {
    id: 'production-internship-1',
    course: '生产实习',
    name: '首期',
    status: 'running',
    start: '11 月 30 日',
    note: '四周结课，按积分结算。',
    sections: [
      {
        label: '课程安排（四周一个 Phase）',
        items: [
          '第 1 周 测评：四个业务线 Lite（数据／课堂／云／咨询）各试用一遍，交试用记录。',
          '第 2 周 提案：给课堂 Site、课堂 Lite 各提一条 Issue，拿到受理。',
          '第 3 周 贡献：在已受理的 Issue 上开 PR、过评审、合入，拿到带署名的 commit。',
          '第 4 周 反馈：课堂 Site 找 5 名陌生人、课堂 Lite 找 3 名学员加 2 名未报名者，收原话与卡点数。',
          '一周一类任务，前一周的产物是后一周的起点；四周走完合成一个 Phase。',
        ],
      },
      {
        label: '组织与晋升',
        items: [
          '班委：班长、副班长各 1 名，另设若干委员；班委会拟班级制度，每周同步任务进度、总结问题，出纪要。',
          '班级代表大会：由实训基地骨干与班级表现优秀、积极的同学组成；班委会提交的制度须经代表大会审议，未通过退回修改再交。',
          '晋升路径：有意向加入实训基地的同学 → 班委 → 实训基地。',
          '实训基地是公司内部项目，与其他单位无合作办学关系，含多个项目；进去满 3 个月可发实习证明。',
        ],
      },
      {
        label: '结课与证明',
        items: [
          '结课后按制度发一个月左右的短期实习证明；三个月以上的实习证明由实训基地按制度提供。',
          '四周统一按积分结算，积分可兑换量潮课堂其他课程（政策制定中）。',
        ],
      },
      {
        label: '交作业',
        items: [
          '尽量用飞书在线表单提交，便于查看；表单入口在班级群公告。',
          '不必长篇大论，一两句话也行；不能完全用 AI、照搬群里示例，要体现自己的体验。',
          '已提交的可以改，不要重复提交。细则以群内《作业相关细则》最新版为准。',
        ],
      },
    ],
  },
]
