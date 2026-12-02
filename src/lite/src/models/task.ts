// 任务契约：与 qtcloud-crowd lite 结构一致——列表放摘要，详情放结构化章节，按字段渲染不落 Markdown。
// 差别只有一处：本仓不带两把尺 tags（分类与方法归库存侧 qtcloud-crowd lite）。
// 静态数据先行，页面只认本形状；provider v0.2 就绪后换数据源，页面不动
export interface TaskDetail {
  business: string
  category: string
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
    category: '测评',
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

// 静态任务数据：试用任务与小说发行任务，正文与档案同源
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
    "slug": "novel-distribution",
    "title": "小说发行工作室",
    "description": "在晋江完成实际发行动作，在小红书发布推广内容并验证陌生读者反馈。",
    "status": "todo",
    "detail": {
      "business": "小说发行",
      "category": "发行",
      "status": "待认领",
      "background": "对已获作者授权的晋江连载小说开展真实发行推广。工作室不创作正文，目标是让陌生读者愿意点开作品并继续阅读，跑通作品展示优化、推广发布与反馈复盘的闭环。",
      "content": [
        "核对作品与授权素材，存档作品页和数据基线；明确渠道负责人及交接安排。",
        "提炼作品类型、差异化卖点、人物魅力与阅读吸引力，准备至少两个可比较的切口；封面缩小后仍能辨识类型。",
        "在晋江实际完成至少一项获授权的作品页优化（文案、封面或试读展示等），核对发布结果；正文与设定修改须经作者确认。",
        "在授权小红书账号实际发布至少一条面向陌生读者的推广内容，记录发布链接和反馈。",
        "组织至少五名未接触作品的读者测试物料，记录其对类型与卖点的理解；每周复盘阅读、收藏及评论等实际可获取的数据，周报周五提交。",
        "汇总执行证据与复盘，任务结束交还权限；可选整理可复用物料及发行摩擦清单。"
      ],
      "inputs": [
        "作品链接、已发布正文及授权素材，由负责人在启动时提供。",
        "晋江及小红书任务期授权，由负责人单独交付。",
        "启动前确认交付日期、数据基线及预警阈值、分工轮换、跨部门接口和交付位置。"
      ],
      "deliverable": "晋江作品页实际更新记录、小红书推广成品及可访问链接、陌生读者测试记录、执行截图与复盘纪要；提交至启动时确认的交付位置。可选交付复用素材与发行摩擦清单。",
      "acceptance": [
        "晋江至少一项发行动作实际发布，后台记录与作品页一致。",
        "小红书至少一条推广内容实际发布，链接可访问且发布后24小时内未删除（合规应急下架须记录并重新验收）。",
        "至少五名陌生读者参与测试，其中至少三人能准确概括作品类型并说出吸引自己的卖点。",
        "提供改动前后截图、发布链接、测试记录和复盘记录。",
        "全程符合平台规则及授权范围，素材原创或已授权；触碰红线不通过。"
      ],
      "notes": [
        "不刷量、不买榜、不虚假宣传、不违规引流；不泄露作者身份，不歪曲作品、不发布敏感、低俗、违法或引战内容，不私下交易，不擅自转载正文或大段剧透。",
        "作者保留正文、设定、账号处置、预算及重大宣传口径决策权；工作室在已确认口径和授权范围内自主发布并留痕，不逐条审稿。",
        "不强制催稿、不承诺未确认的更新节奏；不修改账号密码或绑定信息，不删除原有内容。",
        "发生平台异常立即暂停并报告；舆论争议24小时内报告。成员退出须完成交接。",
        "不以排名、收藏增量或主观社媒反馈作为通过条件；数据只用于复盘，不公开内部数据。"
      ]
    }
  },
]
