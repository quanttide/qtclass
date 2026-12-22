import { stripFrontmatter } from '../utils/frontmatter'
import examples from '../../data/examples.json'

// 课堂卡片口径与详情正文分开：卡片元数据在此固定，正文取自宣传册静态副本
export type ClassroomCourse = {
  slug: string
  courseKey: string
  name: string
  status: string
  term: string
  price: string
  summary: string
}

export const CLASSROOM_COURSES: ClassroomCourse[] = [
  {
    slug: 'vibe-coding',
    courseKey: 'vibe-coding',
    name: 'AI 编程班',
    status: '本期已结束',
    term: '12 月第 1 期',
    price: '99 元起',
    summary: '一周快速入门 AI 编程，把已上线的摆摊游戏改造成属于你自己的版本。',
  },
  {
    slug: 'vibe-creating-free',
    courseKey: 'vibe-creating',
    name: 'AI 创意班',
    status: '招生中',
    term: '首期',
    price: '免费',
    summary: '从一段小说到一张图：让 AI 教你读懂原文、写提示词、生成图片，最后教你自己写。',
  },
  {
    slug: 'vibe-working-free',
    courseKey: 'vibe-working',
    name: 'AI 办公班',
    status: '招生中',
    term: '首期',
    price: '免费',
    summary: '以总裁视角查运营：挑三个同类小游戏扒广告，做成对照卡，挑出最该抄的一条。',
  },
]

// 与 Lite 的 /content.examples 字段一致，静态发布时只同步可公开展示的记录。
export type CourseExample = {
  course: string
  title: string
  note: string
  action: string
  url: string
}

// 班级 slug 与 Lite 课程键可能不同。静态站按课程键复用同一组示例。
export function classroomExamples(slug: string): CourseExample[] {
  const course = CLASSROOM_COURSES.find((item) => item.slug === slug)
  return examples.filter((example) => example.course === course?.courseKey)
}

// 标准课之外的企业与高校合作，按需求单独洽谈
export type CustomOffer = {
  name: string
  summary: string
  action: string
  href: string
}

const CUSTOM_EMAIL = 'class@quanttide.com'

export const CUSTOM_OFFERS: CustomOffer[] = [
  {
    name: 'B 端 · 企业定制',
    summary: '以真实业务任务为教材的企业培训，按团队需求定制内容与节奏。',
    action: '发邮件洽谈',
    href: `mailto:${CUSTOM_EMAIL}`,
  },
  {
    name: 'G 端 · 校企合作',
    summary: '为高校定制完整课程方案：课程体系、讲义与实验、授课与考核，教学与教研按合同合作。',
    action: '发邮件洽谈',
    href: `mailto:${CUSTOM_EMAIL}`,
  },
]

const courseModules = import.meta.glob('/data/classroom/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

// 按 slug 取详情正文，未知 slug 返回 null
export function classroomContent(slug: string): string | null {
  const raw = courseModules[`/data/classroom/${slug}.md`]
  return raw ? stripFrontmatter(raw) : null
}
