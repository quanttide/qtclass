// 内容服务：版本闸、失败重试、载荷校验——页面能否渲染全看这几条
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

function stubFetch(body: unknown, status = 200) {
  const mock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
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

  it('一次拿全五类数据（含学年字典）', async () => {
    stubFetch(testContent)
    const content = await loadContent()
    expect(content.levels.length).toBe(testContent.levels.length)
    expect(content.courses.length).toBe(testContent.courses.length)
    expect(content.lessons.length).toBe(testContent.lessons.length)
    expect(content.cohorts.length).toBe(testContent.cohorts.length)
    expect(content.examples.length).toBe(testContent.examples.length)
  })

  it('版本不认识：抛 ContentError，不拿字段硬渲染', async () => {
    stubFetch({ ...testContent, version: 99 })
    await expect(reloadContent()).rejects.toBeInstanceOf(ContentError)
    await expect(reloadContent()).rejects.toThrow(/不兼容/)
  })

  it('缺集合：抛 ContentError 并点名缺哪一类', async () => {
    const rest: Record<string, unknown> = { ...testContent }
    delete rest.lessons
    stubFetch(rest)
    await expect(reloadContent()).rejects.toThrow(/缺 lessons/)
  })

  it('缺 levels 学年字典：抛 ContentError 并点名', async () => {
    const rest: Record<string, unknown> = { ...testContent }
    delete rest.levels
    stubFetch(rest)
    await expect(reloadContent()).rejects.toThrow(/缺 levels/)
  })

  it('levels 字典项结构不合法或 key 重复：抛 ContentError', async () => {
    stubFetch({
      ...testContent,
      levels: [{ key: '大一', sortOrder: 1 }, { key: '大一', sortOrder: 2 }],
    })
    await expect(reloadContent()).rejects.toThrow(/重复 key/)
    stubFetch({ ...testContent, levels: [{ key: '大一' }] })
    await expect(reloadContent()).rejects.toThrow(/sortOrder/)
  })

  it('字典外学年不判整份载荷非法（归尾降级由页面负责）', async () => {
    stubFetch({
      ...testContent,
      courses: [{ ...testContent.courses[0], level: '研三' }],
    })
    const content = await reloadContent()
    expect(content.courses[0].level).toBe('研三')
  })

  it('网关 504：带状态码抛出，闸门据此提示「正在唤醒」', async () => {
    stubFetch({}, 504)
    await expect(reloadContent()).rejects.toMatchObject({ status: 504 })
  })

  it('网络不通：给中文口径，不把浏览器的 Failed to fetch 漏到界面', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(reloadContent()).rejects.toMatchObject({ kind: 'network' })
    await expect(reloadContent()).rejects.toThrow(/连不上内容服务/)
  })

  it('并发装载只发一次请求', async () => {
    const mock = stubFetch(testContent)
    await Promise.all([loadContent(), loadContent(), loadContent()])
    expect(mock).toHaveBeenCalledTimes(1)
  })

  it('注入夹具后不再走网络', async () => {
    const mock = stubFetch({ ...testContent, version: 99 })
    setContentForTest(testContent)
    await expect(loadContent()).resolves.toBe(testContent)
    expect(mock).not.toHaveBeenCalled()
  })
})
