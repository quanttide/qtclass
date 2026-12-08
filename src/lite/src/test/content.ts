// 测试夹具：内容一律来自 provider 仓内载荷（GET /content 的同一份数据）。
// 这样测试走的是真实链路——provider 数据 → lite 渲染；内容变更时断言随 provider 一起更新。
import courses from '../../../provider/internal/content/data/lite-courses.json'
import cohorts from '../../../provider/internal/content/data/cohorts.json'
import examples from '../../../provider/internal/content/data/examples.json'
import lessons from '../../../provider/internal/content/data/lessons.json'
import tasks from '../../../provider/internal/content/data/tasks.json'
import { setContentForTest } from '../services/content'
import type { Content } from '../services/content'
import type { Course } from '../models/course'
import type { Cohort } from '../models/cohort'
import type { Example } from '../models/example'
import type { Lesson } from '../models/lesson'
import type { Task } from '../models/task'

export const testContent: Content = {
  version: 1,
  courses: courses as unknown as Course[],
  cohorts: cohorts as unknown as Cohort[],
  examples: examples as unknown as Example[],
  lessons: lessons as unknown as Lesson[],
  tasks: tasks as unknown as Task[],
}

/** 装载夹具内容（每个用例渲染前调用） */
export function installContent(): void {
  setContentForTest(testContent)
}
