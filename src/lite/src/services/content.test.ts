// 内容服务：分接口装载、失败重试、载荷校验——页面能否渲染全看这几条
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  ContentError,
  currentContent,
  loadContent,
  reloadContent,
  setContentForTest,
  hasContent,
} from './content'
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

describe('内容服务', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('未装载就取内容：直接报错，不返回空数组糊弄页面', () => {
    expect(hasContent()).toBe(false)
    expect(() => currentContent()).toThrow(/尚未装载/)
  })

  it('分五个接口取回并汇总五类数据（含学年字典）', async () => {
    stubFetch(endpointBodies())
    const content = await loadContent()
    expect(content.levels.length).toBe(testContent.levels.length)
    expect(content.courses.length).toBe(testContent.courses.length)
    expect(content.lessons.length).toBe(testContent.lessons.length)
    expect(content.classes.length).toBe(testContent.classes.length)
    expect(content.examples.length).toBe(testContent.examples.length)
  })

  it('courses 接口缺 courses 键：抛 ContentError 并点名', async () => {
    stubFetch({ ...endpointBodies(), '/courses': { body: {} } })
    await expect(reloadContent()).rejects.toThrow(/缺 courses/)
  })

  it('lessons 接口不是数组：抛 ContentError 并点名', async () => {
    stubFetch({ ...endpointBodies(), '/lessons': { body: {} } })
    await expect(reloadContent()).rejects.toThrow(/lessons 应为数组/)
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
    await expect(reloadContent()).rejects.toThrow(/重复 key/)
    stubFetch({ ...endpointBodies(), '/levels': { body: [{ key: '大一' }] } })
    await expect(reloadContent()).rejects.toThrow(/sortOrder/)
  })

  it('字典外学年不判载荷非法（归尾降级由页面负责）', async () => {
    stubFetch({
      ...endpointBodies(),
      '/courses': {
        body: { courses: [{ ...testContent.courses[0], level: '研三' }] },
      },
    })
    const content = await reloadContent()
    expect(content.courses[0].level).toBe('研三')
  })

  it('网关 504：带状态码抛出，闸门据此提示「正在唤醒」', async () => {
    stubFetch({ ...endpointBodies(), '/lessons': { status: 504, body: {} } })
    await expect(reloadContent()).rejects.toMatchObject({ status: 504 })
  })

  it('网络不通：给中文口径，不把浏览器的 Failed to fetch 漏到界面', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(reloadContent()).rejects.toMatchObject({ kind: 'network' })
    await expect(reloadContent()).rejects.toThrow(/连不上内容服务/)
  })

  it('并发装载只发一次请求', async () => {
    const mock = stubFetch(endpointBodies())
    await Promise.all([loadContent(), loadContent(), loadContent()])
    expect(mock).toHaveBeenCalledTimes(5)
  })

  it('注入夹具后不再走网络', async () => {
    const mock = stubFetch(endpointBodies())
    setContentForTest(testContent)
    await expect(loadContent()).resolves.toBe(testContent)
    expect(mock).not.toHaveBeenCalled()
  })

  it('内容错误类型带 kind 与 status', () => {
    const err = new ContentError('x', 503, 'http')
    expect(err.kind).toBe('http')
    expect(err.status).toBe(503)
  })
})
