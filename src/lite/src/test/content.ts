// 测试夹具：合成假数据，字段形状照各内容接口（/levels /courses /classes /examples /lessons）；班级属学习云数据。
// 内容实体与展示投影在 tests/fixtures/sample-content/cloud/（课程云导出），班级在 learn/（学习云导出）；
// 学年字典与 Lite 合成载荷在本目录 fixtures/。
// 众包任务面已下线：夹具不再引入 crowd/tasks.json。
import courses from './fixtures/lite-courses.json'
import levels from './fixtures/levels.json'
import classes from '../../../../tests/fixtures/sample-content/learn/classes.json'
import examples from './fixtures/examples.json'
import lessons from './fixtures/lessons.json'
import { setContentForTest } from '../services/content'
import type { Content } from '../services/content'
import type { Course } from '../models/course'
import type { Class } from '../models/class'
import type { Example } from '../models/example'
import type { Level } from '../models/level'
import type { Lesson } from '../models/lesson'

export const testContent: Content = {
  levels: levels as unknown as Level[],
  courses: courses as unknown as Course[],
  classes: classes as unknown as Class[],
  examples: examples as unknown as Example[],
  lessons: lessons as unknown as Lesson[],
}

/** 装载夹具内容（每个用例渲染前调用） */
export function installContent(): void {
  setContentForTest(testContent)
}
