// 任务契约：与 qtcloud-crowd lite 结构一致——列表放摘要，详情放结构化章节，按字段渲染不落 Markdown。
// 差别有两处：本仓不带两把尺 tags，也不带类别——学员端只列具体任务，分类与方法归库存侧 qtcloud-crowd lite。
// 数据由 qtclass-provider 下发（GET /content 的 tasks），页面只认本形状
import { currentContent } from '../services/content'

export interface TaskDetail {
  business: string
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

export function allTasks(): Task[] {
  return currentContent().tasks
}
