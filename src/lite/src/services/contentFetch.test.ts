import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchContentWithRetry } from './contentFetch'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('fetchContentWithRetry', () => {
  it('首次 502、第二次 200：重试后成功，共调用 2 次', async () => {
    const ok = new Response('ok', { status: 200 })
    const mock = vi
      .fn()
      .mockResolvedValueOnce(new Response('bad', { status: 502 }))
      .mockResolvedValueOnce(ok)
    vi.stubGlobal('fetch', mock)

    const resp = await fetchContentWithRetry('https://x/content')
    expect(resp.status).toBe(200)
    expect(mock).toHaveBeenCalledTimes(2)
  })

  it('404 是确定性错误，不重试', async () => {
    const mock = vi.fn().mockResolvedValue(new Response('missing', { status: 404 }))
    vi.stubGlobal('fetch', mock)

    const resp = await fetchContentWithRetry('https://x/missing')
    expect(resp.status).toBe(404)
    expect(mock).toHaveBeenCalledTimes(1)
  })

  it('连续 503 达到 attempts 后返回最后一次响应', async () => {
    const mock = vi.fn().mockResolvedValue(new Response('busy', { status: 503 }))
    vi.stubGlobal('fetch', mock)

    const resp = await fetchContentWithRetry('https://x/busy', undefined, 2)
    expect(resp.status).toBe(503)
    expect(mock).toHaveBeenCalledTimes(2)
  })

  it('AbortSignal 已中止时立即抛 AbortError，不发请求', async () => {
    const controller = new AbortController()
    controller.abort()
    const mock = vi.fn()
    vi.stubGlobal('fetch', mock)

    await expect(fetchContentWithRetry('https://x', { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    })
    expect(mock).not.toHaveBeenCalled()
  })
})
