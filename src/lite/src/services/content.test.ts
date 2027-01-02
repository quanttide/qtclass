// 内容服务：按资源独立装载/缓存、载荷校验、冷启动 502/503/504 唤醒重试。
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  ContentError,
  currentCourses,
  currentContent,
  getResourceSnapshot,
  hasResource,
  loadClasses,
  loadCourses,
  loadLessons,
  loadLevels,
  reloadResource,
  resetContentForTest,
  setContentForTest,
  setResourceForTest,
  subscribeContent,
} from './content'
import { WAKING_HINT, wakingRetryHint } from './waking'
import { testContent } from '../test/content'
import type { Content } from '../models/content'

type Responder = { status?: number; body?: unknown }

function endpointBodies(content: Content = testContent): Record<string, Responder> {
  return {
    '/levels': { body: content.levels },
    '/courses': { body: { courses: content.courses } },
    '/classes': { body: content.classes },
    '/examples': { body: content.examples },
    '/lessons': { body: content.lessons },
  }
}

function stubFetch(responses: Record<string, Responder>) {
  const mock = vi.fn().mockImplementation(async (input: string) => {
    const path = Object.keys(responses).find((p) => String(input).endsWith(p))
    const r = path ? responses[path] : { status: 404, body: {} }
    const status = r.status ?? 200
    return { ok: status >= 200 && status < 300, status, json: async () => r.body }
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

function statusFetch(statuses: number[], body: unknown) {
  let index = 0
  return vi.fn().mockImplementation(async () => {
    const status = statuses[Math.min(index++, statuses.length - 1)]
    const ok = status >= 200 && status < 300
    return { ok, status, json: async () => (ok ? body : {}) }
  })
}

describe('内容服务（按资源装载）', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    resetContentForTest()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('未装载就取内容：直接报错，不返回空数组糊弄页面', () => {
    expect(hasResource('courses')).toBe(false)
    expect(() => currentCourses()).toThrow(/尚未装载/)
  })

  it('按资源独立装载：只请求该资源接口，并各自缓存', async () => {
    const mock = stubFetch(endpointBodies())
    const levels = await loadLevels()
    expect(levels).toEqual(testContent.levels)
    expect(mock).toHaveBeenCalledTimes(1)
    expect(String(mock.mock.calls[0][0])).toMatch(/\/levels$/)
    expect(hasResource('courses')).toBe(false)
    expect(hasResource('lessons')).toBe(false)

    await loadLevels()
    expect(mock).toHaveBeenCalledTimes(1)

    const courses = await loadCourses()
    expect(courses).toEqual(testContent.courses)
    expect(mock).toHaveBeenCalledTimes(2)
    expect(String(mock.mock.calls[1][0])).toMatch(/\/courses$/)
  })

  it('并发装载同一资源只发一次请求；不同资源互不合并', async () => {
    const mock = stubFetch(endpointBodies())
    await Promise.all([loadCourses(), loadCourses(), loadCourses()])
    expect(mock).toHaveBeenCalledTimes(1)
    await Promise.all([loadClasses(), loadLessons()])
    expect(mock).toHaveBeenCalledTimes(3)
  })

  it('任何路径都不请求 /content 聚合接口', async () => {
    const mock = stubFetch(endpointBodies())
    await Promise.all([loadLevels(), loadCourses(), loadClasses(), loadLessons()])
    const paths = mock.mock.calls.map(([url]) => String(url))
    expect(paths.some((path) => path.endsWith('/content'))).toBe(false)
  })

  it('courses 接口缺 courses 键：抛 ContentError 并点名', async () => {
    stubFetch({ ...endpointBodies(), '/courses': { body: {} } })
    await expect(reloadResource('courses')).rejects.toThrow(/缺 courses/)
    expect(getResourceSnapshot('courses').error?.message).toMatch(/缺 courses/)
  })

  it('lessons 接口不是数组：抛 ContentError 并点名', async () => {
    stubFetch({ ...endpointBodies(), '/lessons': { body: {} } })
    await expect(reloadResource('lessons')).rejects.toThrow(/lessons 应为数组/)
  })

  it('levels 字典项结构不合法或 key 重复：抛 ContentError', async () => {
    stubFetch({
      ...endpointBodies(),
      '/levels': {
        body: [
          { key: '大一', sortOrder: 1 },
          { key: '大一', sortOrder: 2 },
        ],
      },
    })
    await expect(reloadResource('levels')).rejects.toThrow(/重复 key/)
    stubFetch({ ...endpointBodies(), '/levels': { body: [{ key: '大一' }] } })
    await expect(reloadResource('levels')).rejects.toThrow(/sortOrder/)
  })

  it('字典外学年不判载荷非法（归尾降级由页面负责）', async () => {
    stubFetch({
      ...endpointBodies(),
      '/courses': {
        body: { courses: [{ ...testContent.courses[0], level: '研三' }] },
      },
    })
    const courses = await reloadResource('courses')
    expect(courses[0].level).toBe('研三')
  })

  it('网络不通：给中文口径，不把浏览器的 Failed to fetch 漏到界面', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(reloadResource('courses')).rejects.toMatchObject({ kind: 'network' })
    await expect(reloadResource('courses')).rejects.toThrow(/连不上内容服务/)
  })

  it('注入夹具后不再走网络', async () => {
    const mock = stubFetch(endpointBodies())
    setContentForTest(testContent)
    await expect(loadCourses()).resolves.toEqual(testContent.courses)
    expect(mock).not.toHaveBeenCalled()
    expect(currentContent()).toEqual(testContent)
  })

  it('单资源注入只让该资源就绪', () => {
    setResourceForTest('lessons', testContent.lessons)
    expect(hasResource('lessons')).toBe(true)
    expect(hasResource('courses')).toBe(false)
  })

  it('内容错误类型带 kind 与 status', () => {
    const err = new ContentError('x', 503, 'http')
    expect(err.kind).toBe('http')
    expect(err.status).toBe(503)
  })
})

describe('冷启动唤醒重试', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    resetContentForTest()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it.each([502, 503, 504])('遇到 %s 视为冷启动：提示正在唤醒并自动重试成功', async (status) => {
    const mock = statusFetch([status, 200], { courses: testContent.courses })
    vi.stubGlobal('fetch', mock)

    const pending = loadCourses()
    await Promise.resolve()
    await Promise.resolve()
    expect(getResourceSnapshot('courses').waking).toBe(true)
    expect(getResourceSnapshot('courses').attempt).toBe(2)
    expect(wakingRetryHint(2, 3)).toMatch(/正在唤醒/)

    await vi.advanceTimersByTimeAsync(3000)
    const courses = await pending
    expect(courses).toEqual(testContent.courses)
    expect(mock).toHaveBeenCalledTimes(2)
    expect(getResourceSnapshot('courses').waking).toBe(false)
  })

  it('连续失败 3 次才报错；期间发出唤醒状态，重试入口可恢复', async () => {
    const mock = statusFetch([504, 504, 504], { courses: testContent.courses })
    vi.stubGlobal('fetch', mock)

    const seen: boolean[] = []
    const unsubscribe = subscribeContent(() => seen.push(getResourceSnapshot('courses').waking))
    const pending = reloadResource('courses')
    const rejection = expect(pending).rejects.toMatchObject({ status: 504 })

    await Promise.resolve()
    await Promise.resolve()
    await vi.advanceTimersByTimeAsync(3000)
    expect(getResourceSnapshot('courses').waking).toBe(true)
    await vi.advanceTimersByTimeAsync(3000)
    await rejection

    expect(mock).toHaveBeenCalledTimes(3)
    expect(seen).toContain(true)
    expect(getResourceSnapshot('courses').error).toMatchObject({ status: 504 })
    expect(getResourceSnapshot('courses').waking).toBe(false)
    expect(WAKING_HINT).toContain('正在唤醒')
    unsubscribe()

    vi.stubGlobal('fetch', statusFetch([200], { courses: testContent.courses }))
    await expect(reloadResource('courses')).resolves.toEqual(testContent.courses)
  })
})
