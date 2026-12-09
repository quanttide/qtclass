// 测试夹具：内容来自仓内测试快照 tests/fixtures/content/（事实源在 OSS，按云分组
// course/ learn/ crowd/；快照不进镜像、不被服务读取）。测试走真实载荷 → lite 渲染；
// 内容大改后用 aliyun oss / ossutil 从 OSS 拉一份刷新快照即可。
import courses from '../../../../tests/fixtures/content/course/lite-courses.json'
import cohorts from '../../../../tests/fixtures/content/learn/cohorts.json'
import examples from '../../../../tests/fixtures/content/course/examples.json'
import lessons from '../../../../tests/fixtures/content/course/lessons.json'
import tasks from '../../../../tests/fixtures/content/crowd/tasks.json'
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
