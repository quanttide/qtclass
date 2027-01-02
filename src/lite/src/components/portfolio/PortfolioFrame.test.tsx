import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import PortfolioFrame from './PortfolioFrame'
import { fetchResolvedHtml, resolveContentUrl } from './portfolioFrameUtils'
import type { Portfolio } from '../../services/portfolios'

function baseWork(over: Partial<Portfolio> = {}): Portfolio {
  return {
    id: 'a1',
    learnerId: 'learner-01',
    classId: 'c1',
    className: 'AI编程班',
    title: '连连看',
    note: '',
    state: '已完成',
    url: 'https://example.com/origin',
    ...over,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('resolveContentUrl', () => {
  it('绝对 http/blob/data 地址原样返回', () => {
    expect(resolveContentUrl('https://x/a.html')).toBe('https://x/a.html')
    expect(resolveContentUrl('blob:abc')).toBe('blob:abc')
  })
  it('相对路径拼到 qtclass 基址', () => {
    const got = resolveContentUrl('/learners/l/portfolios/w/content/index.html')
    expect(got).toMatch(/^https?:\/\/[^/]+\/learners\/l\/portfolios\/w\/content\/index\.html$/)
  })
})

describe('fetchResolvedHtml 开场页跳转', () => {
  it('跟随 location.href 到最终 HTML（最多 3 跳）', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/index.html')) {
        return new Response(`<script>location.href='game.html'</script>`, { status: 200 })
      }
      if (url.endsWith('/game.html')) {
        return new Response('<!doctype html><canvas id="game"></canvas>', { status: 200 })
      }
      return new Response('nf', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const resolved = await fetchResolvedHtml('https://up.example/demo/index.html')
    expect(resolved.src).toBe('https://up.example/demo/game.html')
    expect(resolved.text).toContain('canvas')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('PortfolioFrame', () => {
  beforeEach(() => {
    // jsdom 的对象 URL 未实现：只替换两个静态方法，保留 URL 构造器（不能整体替换 URL）。
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-obj')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  })

  it('html 作品：跟随开场跳转并把注入 base 的 HTML 放进 iframe srcDoc', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/index.html')) {
        return new Response(`<meta charset="utf-8"><script>location.href='game.html'</script>`, {
          headers: { 'Content-Type': 'text/html' },
        })
      }
      return new Response('<!doctype html><html><head></head><body><canvas id="g"></canvas></body></html>', {
        headers: { 'Content-Type': 'text/html' },
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    const work = baseWork({ contentKind: 'html', hostedUrl: 'https://up.example/demo/index.html' })
    const { container } = render(<PortfolioFrame work={work} />)

    const iframe = await waitFor(() => {
      const el = container.querySelector('iframe')
      if (!el) throw new Error('iframe not rendered')
      return el
    })
    const srcdoc = iframe.getAttribute('srcdoc') ?? ''
    expect(srcdoc).toContain('<base href="https://up.example/demo/">')
    expect(srcdoc).toContain('canvas')
    expect(iframe.getAttribute('sandbox')).toContain('allow-scripts')
  })

  it('image 作品：fetch blob 后用对象 URL 渲染 img，卸载时 revoke', async () => {
    const fetchMock = vi.fn(async () =>
      new Response('PNG', { status: 200, headers: { 'Content-Type': 'image/png' } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const work = baseWork({ contentKind: 'image', hostedUrl: 'https://up.example/a.png' })
    const { unmount } = render(<PortfolioFrame work={work} />)
    const img = await screen.findByRole('img', { name: '连连看' })
    expect(img.getAttribute('src')).toBe('blob:mock-obj')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-obj')
  })

  it('无 hostedUrl 且 dead：显示失效与原始出处，不发请求', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const work = baseWork({ linkStatus: 'dead' })
    render(<PortfolioFrame work={work} />)
    expect(screen.getByText('原托管已失效 · 存档待补')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '打开原始出处 →' })).toHaveAttribute(
      'href',
      'https://example.com/origin',
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('无 hostedUrl 的普通作品：提示前往原始出处', () => {
    render(<PortfolioFrame work={baseWork()} />)
    expect(screen.getByText('该作品暂未接入课堂内容服务，请前往原始出处查看。')).toBeInTheDocument()
  })

  it('内容请求失败：显示错误与重试按钮，点击重新发起', async () => {
    // 首次确定性 404（不触发退避重试）→ 立即错误态；点重试后恢复为可渲染 HTML。
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('missing', { status: 404 }))
      .mockResolvedValueOnce(
        new Response('<!doctype html><body><canvas id="g"></canvas></body>', { status: 200 }),
      )
    vi.stubGlobal('fetch', fetchMock)

    const work = baseWork({ contentKind: 'html', hostedUrl: 'https://up.example/x/index.html' })
    const { container } = render(<PortfolioFrame work={work} />)
    const retry = await screen.findByRole('button', { name: '重新加载' })
    expect(container.textContent).toContain('作品内容加载失败')
    retry.click()
    await waitFor(() => expect(container.querySelector('iframe')).toBeTruthy())
  })
})
