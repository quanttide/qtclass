// 课堂内容的内存集装：页面装载时分别取 /levels /courses /classes /examples /lessons，
// 各接口各管一类事实（课程云：学年字典 / 课程 / 示例 / 课时；学习云：班级），本端只做汇总装载。
// 众包任务面已下线：校验不认 tasks / taskProgress 两个键。
import type { Course } from './course'
import type { Class } from './class'
import type { Example } from './example'
import type { Level } from './level'
import type { Lesson } from './lesson'

export interface Content {
  /** 学年字典（课程云后台维护，按 sortOrder 升序） */
  levels: Level[]
  courses: Course[]
  /** 学习云班级 */
  classes: Class[]
  /** 课程云课程实体上的示例 */
  examples: Example[]
  lessons: Lesson[]
}

export type ContentErrorKind = 'http' | 'network' | 'parse'

/** 内容异常：区分 HTTP 错误、网络错误与载荷解析/校验错误 */
export class ContentError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly kind: ContentErrorKind = 'http',
  ) {
    super(message)
  }
}
