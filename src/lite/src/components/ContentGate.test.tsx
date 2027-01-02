// 按资源闸门：装载骨架、冷启动唤醒重试、逐资源失败降级、页面不等待未用到的资源
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { testContent } from '../test/content'
import { resetContentForTest, setContentForTest } from '../services/content'
import { WAKING_HINT } from '../services/waking'

function bodies(): Record<string, { status?: number; body?: unknown }> {
  return {
    '/levels': { body: testContent.levels },
    '/courses': { body: { courses: testContent.courses } },
    '/classes': { body: testContent.classes },
    '/examples': { body: testContent.examples },
    '/lessons': { body: testContent.lessons },
  }
}

function contentStub(overrides: Record<string, { status?: number; body?: unknown }> = {}) {
  const responses = { ...bodies(), ...overrides } as Record<string, { status?: number; body?: unknown }>
  return vi.fn(async (input: RequestInfo | URL) => {
    const path = Object.keys(responses).find((p) => String(input).endsWith(p))
    const resp = path ? responses[path] : { body: [] }
    const status = (resp as { status?: number }).status ?? 200
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => (resp as { body?: unknown }).body ?? [],
    }
  })
}

describe('内容闸门', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    resetContentForTest()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('装载中保留外壳，只挡内容区，不给白屏', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(screen.getByRole('heading', { name: '量潮课堂' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument()
    expect(screen.getByText('正在加载课程内容…')).toBeInTheDocument()
  })

  it('装载中深链直达课时：顶栏返回仍可用，退回课程页', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    window.history.pushState({}, '', '/lessons/code-01-first')
    render(<App />)
    expect(screen.getByText('正在加载课程内容…')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '返回' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
  })

  it('网关 504 重试期间提示正在唤醒；耗尽后可重试恢复', async () => {
    vi.useFakeTimers()
    let fail = true
    const base = contentStub()
    const mock = vi.fn(async (input: RequestInfo | URL) => {
      if (fail) return { ok: false, status: 504, json: async () => ({}) }
      return base(input)
    })
    vi.stubGlobal('fetch', mock)
    window.history.pushState({}, '', '/classroom')
    render(<App />)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(20)
    })
    expect(screen.getByText(/正在唤醒/)).toBeInTheDocument()
    expect(screen.queryByText(WAKING_HINT)).toBeNull()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000)
    })
    expect(screen.getByText(WAKING_HINT)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重新加载' })).toBeInTheDocument()

    fail = false
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
      await vi.advanceTimersByTimeAsync(20)
    })
    expect(screen.getByText('示例创意')).toBeInTheDocument()
  })

  it('内容接口结构不合法：说清哪项字段不对，不猜字段', async () => {
    vi.stubGlobal(
      'fetch',
      contentStub({ '/levels': { body: [{ key: '大一' }] } }),
    )
    window.history.pushState({}, '', '/classroom')
    render(<App />)
    expect(await screen.findByText(/sortOrder/)).toBeInTheDocument()
    // 学年字典失败不挡课程卡（用课程里的学年 key 降级分组）
    expect(screen.getByText('示例创意')).toBeInTheDocument()
  })
})

describe('按页面/按区块取数与失败降级', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    resetContentForTest()
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('「我的」页不依赖内容：未登录直接可读，不发内容请求', async () => {
    const mock = vi.fn(async () => {
      throw new Error('不应发请求')
    })
    vi.stubGlobal('fetch', mock)
    window.history.pushState({}, '', '/mine')
    render(<App />)
    expect(await screen.findByText('登录后展示账号信息')).toBeInTheDocument()
    expect(mock).not.toHaveBeenCalled()
  })

  it('已登录「我的」页：内容挂起时账号卡可读，仅我报的班区块等待', async () => {
    localStorage.setItem('quanttide-auth-jwt', 'jwt-1')
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.endsWith('/userinfo')) {
          return { ok: true, status: 200, json: async () => ({ sub: 's', username: 'zhangsan', nickname: '张三', email: '', phone: '' }) }
        }
        if (url.endsWith('/enrollments')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              enrollments: [{ id: 'e1', classId: 'demo-programming-1', subject: 's', username: 'zhangsan', createdAt: '' }],
            }),
          }
        }
        if (url.endsWith('/classes') || url.endsWith('/courses') || url.endsWith('/qtcloud-learn/classes')) {
          return new Promise(() => {})
        }
        return { ok: true, status: 200, json: async () => [] }
      }),
    )
    window.history.pushState({}, '', '/mine')
    render(<App />)
    await waitFor(() => expect(screen.getByText('张三')).toBeInTheDocument())
    expect(screen.getByText('用户名：zhangsan')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('正在加载我报的班…')).toBeInTheDocument())
  })

  it('课程页只请求课程与学年，不请求班级/示例/课时/聚合内容', async () => {
    const mock = contentStub()
    vi.stubGlobal('fetch', mock)
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(await screen.findByText('示例创意')).toBeInTheDocument()
    const paths = mock.mock.calls.map(([url]) => new URL(String(url)).pathname)
    expect(new Set(paths)).toEqual(new Set(['/courses', '/levels']))
    expect(paths).not.toContain('/content')
  })

  it('课程详情各小节独立：示例失败只影响示例区块，页眉与课时照常', async () => {
    let examplesFail = true
    const base = contentStub()
    const mock = vi.fn(async (input: RequestInfo | URL) => {
      if (examplesFail && String(input).endsWith('/examples')) {
        return { ok: false, status: 500, json: async () => ({}) }
      }
      return base(input)
    })
    vi.stubGlobal('fetch', mock)
    window.history.pushState({}, '', '/courses/demo-code')
    render(<App />)

    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: '示例编程' })).toBeInTheDocument())
    await waitFor(() => expect(screen.getByText('内容加载失败')).toBeInTheDocument())
    expect(screen.getByRole('link', { name: /示例编程第一课/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重新加载' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /试玩游戏/ })).toBeNull()

    examplesFail = false
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    await waitFor(() => expect(screen.getByRole('link', { name: /试玩游戏/ })).toBeInTheDocument())
  })

  it('课时详情只请求 lessons，不请求课程/班级/示例/学年', async () => {
    const mock = contentStub()
    vi.stubGlobal('fetch', mock)
    window.history.pushState({}, '', '/lessons/create-01-one')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: '示例创意第一课' })).toBeInTheDocument()
    const paths = mock.mock.calls.map(([url]) => new URL(String(url)).pathname)
    expect(paths).toEqual(['/lessons'])
  })
})

describe('未知字段降级', () => {
  beforeEach(resetContentForTest)

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('场景里出现本端不认识的字段：忽略额外字段，其余照常渲染', () => {
    const lesson = testContent.lessons.find((item) => item.name === 'code-01-first')
    if (!lesson) throw new Error('夹具缺 code-01-first 课时')
    const withExtra = {
      ...testContent,
      lessons: testContent.lessons.map((item) =>
        item.name === 'code-01-first'
          ? {
              ...item,
              scenes: item.scenes.map((scene, index) =>
                index === 0
                  ? { ...scene, futureField: { kind: 'future' } }
                  : scene,
              ),
            }
          : item,
      ),
    }
    setContentForTest(withExtra)

    window.history.pushState({}, '', '/lessons/code-01-first')
    render(<App />)
    expect(screen.getByText('示例编程第一课')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /第一步/ })).toBeInTheDocument()
  })
})
