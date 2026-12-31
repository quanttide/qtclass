// 闸门与降级：内容没到时给骨架、失败给提示可重试、块类型不认识时不整页崩
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { testContent } from '../test/content'
import { resetContentForTest, setContentForTest } from '../services/content'

describe('内容闸门', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    resetContentForTest()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('装载中保留页面外壳，只挡内容区，不给白屏', () => {
    // 永不 resolve 的请求：一直停在装载中
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(screen.getByRole('heading', { name: '量潮课堂' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('正在加载课程内容…')
  })

  it('装载中深链直达课时：顶栏返回仍可用，退回课程页', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    window.history.pushState({}, '', '/lessons/code-01-first')
    render(<App />)
    expect(screen.getByText('正在加载课程内容…')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '返回' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
  })

  it('网关 504 提示正在唤醒，点重试后恢复', async () => {
    const bodies: Record<string, unknown> = {
      '/levels': testContent.levels,
      '/courses': { courses: testContent.courses },
      '/classes': testContent.classes,
      '/examples': testContent.examples,
      '/lessons': testContent.lessons,
    }
    let failOnce = true
    const mock = vi.fn().mockImplementation(async (input: string) => {
      if (failOnce) {
        failOnce = false
        return { ok: false, status: 504, json: () => Promise.resolve({}) }
      }
      const path = Object.keys(bodies).find((p) => String(input).endsWith(p))
      return { ok: true, status: 200, json: () => Promise.resolve(path ? bodies[path] : []) }
    })
    vi.stubGlobal('fetch', mock)
    window.history.pushState({}, '', '/classroom')
    render(<App />)

    expect(await screen.findByText('内容服务正在唤醒，稍后再试')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    expect(await screen.findByText('示例创意')).toBeInTheDocument()
    expect(mock.mock.calls.length).toBeGreaterThanOrEqual(6)
  })

  it('内容接口结构不合法：说清哪项字段不对，不猜字段', async () => {
    const bodies: Record<string, unknown> = {
      '/levels': [{ key: '大一' }],
      '/courses': { courses: testContent.courses },
      '/classes': testContent.classes,
      '/examples': testContent.examples,
      '/lessons': testContent.lessons,
    }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: string) => {
        const path = Object.keys(bodies).find((p) => String(input).endsWith(p))
        return { ok: true, status: 200, json: () => Promise.resolve(path ? bodies[path] : []) }
      }),
    )
    window.history.pushState({}, '', '/classroom')
    render(<App />)
    expect(await screen.findByText(/sortOrder/)).toBeInTheDocument()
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
