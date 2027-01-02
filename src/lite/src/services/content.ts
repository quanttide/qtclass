// 内容服务：按资源（levels / courses / classes / examples / lessons）各自独立缓存与请求。
// 页面只装载自己真正用到的那几份；任何路径都不再请求聚合 /content。
// 502/503/504 视为冷启动唤醒，自动重试（3 次 × 约 3 秒），期间由闸门给出唤醒提示。
import {
  ContentError,
  type Content,
  type ContentErrorKind,
} from '../models/content'
import type { Class } from '../models/class'
import type { Course } from '../models/course'
import type { Example } from '../models/example'
import type { Lesson } from '../models/lesson'
import type { Level } from '../models/level'
import {
  parseClasses,
  parseCourses,
  parseExamples,
  parseLessons,
  parseLevels,
} from './contentValidation'
import {
  WAKING_RETRIES,
  isWakingStatus,
  retryOnWaking,
} from './waking'

/** 内容基址：qtclass-provider（各资源接口），构建注入 `QTCLASS_API_BASE_URL` */
export const CONTENT_API_BASE_URL: string =
  import.meta.env.QTCLASS_API_BASE_URL || 'http://localhost:8080'

/** 学习云基址：报名、报名名单与课时进度直连 qtcloud-learn，缺省取内容基址同域名下的 `/qtcloud-learn` */
function learnBaseFrom(contentBase: string): string {
  try {
    return `${new URL(contentBase).origin}/qtcloud-learn`
  } catch {
    return 'https://api.quanttide.com/qtcloud-learn'
  }
}

export const LEARN_API_BASE_URL: string =
  import.meta.env.QTCLOUD_LEARN_API_BASE_URL || learnBaseFrom(CONTENT_API_BASE_URL)

export { ContentError }
export type { Content, ContentErrorKind }

export type ResourceKey = 'levels' | 'courses' | 'classes' | 'examples' | 'lessons'

export interface ResourceMap {
  levels: Level[]
  courses: Course[]
  classes: Class[]
  examples: Example[]
  lessons: Lesson[]
}

const RESOURCE_KEYS: ResourceKey[] = ['levels', 'courses', 'classes', 'examples', 'lessons']

const RESOURCE_PATHS: Record<ResourceKey, string> = {
  levels: '/levels',
  courses: '/courses',
  classes: '/classes',
  examples: '/examples',
  lessons: '/lessons',
}

const RESOURCE_PARSERS: { [K in ResourceKey]: (body: unknown) => ResourceMap[K] } = {
  levels: parseLevels,
  courses: parseCourses,
  classes: parseClasses,
  examples: parseExamples,
  lessons: parseLessons,
}

export interface ResourceSnapshot<T = unknown> {
  data?: T
  error?: ContentError
  loading: boolean
  waking: boolean
  attempt: number
  retries: number
}

function initialSnapshot(): ResourceSnapshot {
  return {
    data: undefined,
    error: undefined,
    loading: false,
    waking: false,
    attempt: 0,
    retries: WAKING_RETRIES,
  }
}

function emptySnapshots(): Record<ResourceKey, ResourceSnapshot> {
  return {
    levels: initialSnapshot(),
    courses: initialSnapshot(),
    classes: initialSnapshot(),
    examples: initialSnapshot(),
    lessons: initialSnapshot(),
  }
}

let snapshots = emptySnapshots()
let version = 0
const listeners = new Set<() => void>()
const cache: Partial<Record<ResourceKey, unknown>> = {}
const inflight: Partial<Record<ResourceKey, Promise<unknown>>> = {}

function notify(): void {
  version += 1
  listeners.forEach((listener) => listener())
}

function updateSnapshot(name: ResourceKey, patch: Partial<ResourceSnapshot>): void {
  snapshots = { ...snapshots, [name]: { ...snapshots[name], ...patch } }
  notify()
}

export function subscribeContent(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function contentVersion(): number {
  return version
}

export function getResourceSnapshot<K extends ResourceKey>(name: K): ResourceSnapshot<ResourceMap[K]> {
  return snapshots[name] as ResourceSnapshot<ResourceMap[K]>
}

export function hasResource(name: ResourceKey): boolean {
  return snapshots[name].data !== undefined
}

/** 测试清场：把各资源内存缓存与在途请求一起清掉，用例之间互不影响 */
export function resetContentForTest(): void {
  snapshots = emptySnapshots()
  for (const key of RESOURCE_KEYS) {
    delete cache[key]
    delete inflight[key]
  }
  notify()
}

/** 测试注入：绕过网络，直接给夹具内容（五类资源一起填好） */
export function setContentForTest(content: Content): void {
  const next = emptySnapshots()
  for (const key of RESOURCE_KEYS) {
    const data = content[key]
    cache[key] = data
    next[key] = { ...next[key], data }
  }
  snapshots = next
  for (const key of RESOURCE_KEYS) delete inflight[key]
  notify()
}

/** 测试注入：只填某一类资源，验证页面不会等待/请求未用到的资源 */
export function setResourceForTest<K extends ResourceKey>(name: K, data: ResourceMap[K]): void {
  cache[name] = data
  updateSnapshot(name, { data, error: undefined, loading: false, waking: false })
}

function currentResource<K extends ResourceKey>(name: K): ResourceMap[K] {
  const data = snapshots[name].data
  if (data === undefined) {
    throw new Error('内容尚未装载：页面必须在 ContentGate 内渲染')
  }
  return data as ResourceMap[K]
}

export function currentLevels(): Level[] {
  return currentResource('levels')
}

export function currentCourses(): Course[] {
  return currentResource('courses')
}

export function currentClasses(): Class[] {
  return currentResource('classes')
}

export function currentExamples(): Example[] {
  return currentResource('examples')
}

export function currentLessons(): Lesson[] {
  return currentResource('lessons')
}

/** 兼容既有测试/工具：五类资源都已装载时拼成一份 Content */
export function currentContent(): Content {
  return {
    levels: currentLevels(),
    courses: currentCourses(),
    classes: currentClasses(),
    examples: currentExamples(),
    lessons: currentLessons(),
  }
}

export function hasContent(): boolean {
  return RESOURCE_KEYS.every((name) => hasResource(name))
}

async function fetchResource<K extends ResourceKey>(name: K): Promise<ResourceMap[K]> {
  return retryOnWaking(
    async () => {
      let resp: Response
      try {
        resp = await fetch(`${CONTENT_API_BASE_URL}${RESOURCE_PATHS[name]}`, {
          headers: { Accept: 'application/json' },
        })
      } catch {
        // 浏览器抛的是 `Failed to fetch` 这类英文原文，不能漏到界面：学员看到的是断网/服务不可达
        throw new ContentError('连不上内容服务，请检查网络后重试', undefined, 'network')
      }
      if (!resp.ok) {
        throw new ContentError('内容加载失败', resp.status, 'http')
      }
      let body: unknown
      try {
        body = await resp.json()
      } catch {
        throw new ContentError('内容载荷不是合法 JSON', undefined, 'parse')
      }
      return RESOURCE_PARSERS[name](body)
    },
    {
      isWaking: (err) => err instanceof ContentError && isWakingStatus(err.status),
      onRetry: (info) => {
        updateSnapshot(name, {
          waking: true,
          attempt: info.attempt,
          retries: info.retries,
        })
      },
    },
  )
}

/** 按资源装载：各自独立缓存；并发调用同一资源合并成一次请求 */
export function loadResource<K extends ResourceKey>(name: K): Promise<ResourceMap[K]> {
  const existing = cache[name]
  if (existing !== undefined) {
    return Promise.resolve(existing as ResourceMap[K])
  }
  const running = inflight[name]
  if (running) {
    return running as Promise<ResourceMap[K]>
  }
  updateSnapshot(name, {
    loading: true,
    waking: false,
    attempt: 0,
    retries: WAKING_RETRIES,
    error: undefined,
  })
  const promise = fetchResource(name)
    .then((data) => {
      cache[name] = data
      updateSnapshot(name, { data, loading: false, waking: false, error: undefined })
      return data
    })
    .catch((err: unknown) => {
      const error =
        err instanceof ContentError
          ? err
          : new ContentError('内容加载失败，请检查网络后重试', undefined, 'http')
      updateSnapshot(name, { error, loading: false, waking: false })
      throw error
    })
    .finally(() => {
      if (inflight[name] === promise) delete inflight[name]
    })
  inflight[name] = promise
  return promise
}

export function loadLevels(): Promise<Level[]> {
  return loadResource('levels')
}

export function loadCourses(): Promise<Course[]> {
  return loadResource('courses')
}

export function loadClasses(): Promise<Class[]> {
  return loadResource('classes')
}

export function loadExamples(): Promise<Example[]> {
  return loadResource('examples')
}

export function loadLessons(): Promise<Lesson[]> {
  return loadResource('lessons')
}

/** 重试入口：清掉该资源的缓存与错误，重新请求（不动其它资源） */
export function reloadResource<K extends ResourceKey>(name: K): Promise<ResourceMap[K]> {
  delete cache[name]
  delete inflight[name]
  snapshots = { ...snapshots, [name]: initialSnapshot() }
  notify()
  return loadResource(name)
}
