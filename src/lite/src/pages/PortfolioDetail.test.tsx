// 作品 Detail：取档案渲染、缺托管回退外链、404/失败/重试与深链返回
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { resetContentForTest } from '../services/content'

const WORK = {
  id: 'p1',
  learner_id: 'learner-01',
  learner_slug: 'lijiehan',
  learner_name: '李婕菡',
  class_id: 'demo-programming-1',
  class_name: '示例编程',
  title: '连连看',
  note: '三关可玩',
  state: '已完成',
  slug: 'lianliankan-onet',
  url: 'https://example.com/lianliankan',
  content_kind: 'html',
  link_status: 'live',
}

function stubApi(opts: { detail?: unknown; detailFails?: number; works?: unknown[] } = {}) {
  let failures = 0
  const mock = vi.fn(async (url: string) => {
    const path = String(url)
    if (/\/learners\/[^/]+\/portfolios\/[^/]+$/.test(path)) {
      if (opts.detailFails && failures < 1) {
        failures += 1
        return { ok: false, status: 503, json: async () => ({}) }
      }
      if (opts.detail === 'not-found') return { ok: false, status: 404, json: async () => ({}) }
      return { ok: true, status: 200, json: async () => opts.detail ?? WORK }
    }
    if (path.endsWith('/portfolios')) {
      return { ok: true, status: 200, json: async () => opts.works ?? [WORK] }
    }
    if (path.endsWith('/learners')) {
      return { ok: true, status: 200, json: async () => [] }
    }
    throw new Error(`未预期的请求：${path}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

beforeEach(() => {
  localStorage.clear()
  resetContentForTest()
  window.history.pushState({}, '', '/learning/works/lijiehan/lianliankan-onet')
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('作品 Detail', () => {
  it('压入页展示标题、班级状态、学员与原始出处，无托管时给回退不白屏', async () => {
    stubApi()
    render(<App />)

    expect(await screen.findByRole('heading', { level: 2, name: '连连看' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: '主导航' })).toBeNull()
    expect(screen.getByText('示例编程 · 已完成')).toBeInTheDocument()
    expect(screen.getByText('学员：李婕菡 · 班级：示例编程')).toBeInTheDocument()
    expect(screen.getByText('三关可玩')).toBeInTheDocument()
    expect(screen.getByText('该作品暂未接入课堂内容服务，请前往原始出处查看。')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /打开原始出处/ })).toHaveAttribute(
      'href',
      'https://example.com/lianliankan',
    )
  })

  it('档案 404：写作品不存在或已下架，给回作品集入口且不再劝重试', async () => {
    stubApi({ detail: 'not-found' })
    render(<App />)

    expect(await screen.findByText('作品不存在或已下架')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '重新加载' })).toBeNull()
    expect(screen.getByRole('link', { name: '回到作品集' })).toHaveAttribute('href', '/learning/works')
  })

  it('档案加载失败：给重试，点重新加载后恢复', async () => {
    stubApi({ detailFails: 1 })
    render(<App />)

    expect(await screen.findByText('作品暂时没加载，请稍后再试')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    expect(await screen.findByRole('heading', { level: 2, name: '连连看' })).toBeInTheDocument()
  })

  it('深链直达：顶栏返回回作品集', async () => {
    stubApi()
    render(<App />)
    await screen.findByRole('heading', { level: 2, name: '连连看' })
    fireEvent.click(screen.getByRole('button', { name: '返回' }))
    await waitFor(() => expect(window.location.pathname).toBe('/learning/works'))
    expect(await screen.findByText('共 1 件 · 点开卡片直接体验')).toBeInTheDocument()
  })
})
