// 内容服务：课堂 Lite 只留壳，课程、班级、示例、课时、任务全部由 qtclass-provider 下发。
// 一次拿全（GET /content），存在内存里供各模型同步读取——页面不各自请求、不各自兜底。
import type { Course } from '../models/course'
import type { Cohort } from '../models/cohort'
import type { Example } from '../models/example'
import type { Lesson } from '../models/lesson'
import type { Task } from '../models/task'

export const API_BASE_URL: string =
  import.meta.env.VITE_QTCLASS_API_BASE_URL ?? 'http://localhost:8080'

/** 本端能渲染的内容契约版本；服务端版本不认识时不猜字段，页面给提示 */
export const SUPPORTED_CONTENT_VERSION = 1

export interface Content {
  version: number
  courses: Course[]
  cohorts: Cohort[]
  examples: Example[]
  lessons: Lesson[]
  tasks: Task[]
}

/** 内容异常：版本不认识、网关不可用、响应不是合法自持载荷 */
export class ContentError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
  }
}

let loaded: Content | null = null
let inflight: Promise<Content> | null = null

/** 已装载的内容；页面在 ContentGate 之后调用，未装载即编程错误 */
export function currentContent(): Content {
  if (!loaded) {
    throw new Error('内容尚未装载：页面必须在 ContentGate 内渲染')
  }
  return loaded
}

/** 内容是否已装载（闸门据此跳过骨架，测试据此同步渲染） */
export function hasContent(): boolean {
  return loaded !== null
}

/** 测试清场：把内存内容与在途请求一起清掉，用例之间互不影响 */
export function resetContentForTest(): void {
  loaded = null
  inflight = null
}

/** 测试注入：绕过网络，直接给夹具内容 */
export function setContentForTest(content: Content): void {
  loaded = content
  inflight = null
}

function parse(body: unknown): Content {
  if (typeof body !== 'object' || body === null) {
    throw new ContentError('内容载荷不是对象')
  }
  const content = body as Partial<Content>
  if (typeof content.version !== 'number') {
    throw new ContentError('内容载荷缺 version')
  }
  if (content.version !== SUPPORTED_CONTENT_VERSION) {
    throw new ContentError(`内容版本 ${content.version} 与本端不兼容（本端支持 ${SUPPORTED_CONTENT_VERSION}）`)
  }
  for (const key of ['courses', 'cohorts', 'examples', 'lessons', 'tasks'] as const) {
    if (!Array.isArray(content[key])) {
      throw new ContentError(`内容载荷缺 ${key}`)
    }
  }
  return content as Content
}

/** 装载内容：并发调用合并成一次请求，装好后复用 */
export function loadContent(): Promise<Content> {
  if (loaded) {
    return Promise.resolve(loaded)
  }
  if (!inflight) {
    inflight = fetch(`${API_BASE_URL}/content`)
      .then(async (resp) => {
        if (!resp.ok) {
          throw new ContentError('内容加载失败', resp.status)
        }
        return parse(await resp.json())
      })
      .then((content) => {
        loaded = content
        return content
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

/** 重试入口：清掉内存内容与在途请求，重新拉取 */
export function reloadContent(): Promise<Content> {
  loaded = null
  inflight = null
  return loadContent()
}
