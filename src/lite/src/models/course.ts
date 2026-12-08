// 课程清单：课堂页卡片与课程主页共用的唯一来源。
// 数据由 qtclass-provider 下发（GET /content 的 courses），本仓只留形状与取法。
import { currentContent } from '../services/content'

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

export function allCourses(): Course[] {
  return currentContent().courses
}

export function getCourse(slug: string): Course | undefined {
  return allCourses().find((item) => item.slug === slug)
}
