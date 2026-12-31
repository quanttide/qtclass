// 班级：学习云实体。
// 由 qtclass-provider 随 /content 下发（来自学习云 Class）；course 复用课程云课程键类型。
// 报名入口只有一条：学习云报名（`POST /classes/{id}/enrollments`），页面不再展示外部 signup 链接。
import type { CourseKey } from 'quanttide-course'
import { currentContent } from '../services/content'

export type ClassStatus = 'recruiting' | 'running' | 'closed'

export interface Class {
  id: string
  /** 关联课程键（课程云 Course.name / 课堂课程 slug） */
  course: CourseKey
  name: string
  status: ClassStatus
  start?: string
  quota?: string
  window?: string
  apply?: string
  note?: string
  sections?: { label: string; items: string[] }[]
}

export const CLASS_STATUS_LABEL: Record<ClassStatus, string> = {
  recruiting: '招生中',
  running: '进行中',
  closed: '已结课',
}

export function allClasses(): Class[] {
  return currentContent().classes
}

export function classesOf(courseSlug: string): Class[] {
  return allClasses().filter((item) => item.course === courseSlug)
}

export function classById(id: string): Class | undefined {
  return allClasses().find((item) => item.id === id)
}
