// 作品 Gallery：筛选写进 URL、加载/失败/空态、深链不经过内容闸门
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { resetContentForTest } from '../services/content'

const WORKS = [
  {
    id: 'p1',
    learner_id: 'learner-01',
    class_id: 'demo-programming-1',
    class_name: '示例编程',
    title: '连连看',
    note: '三关可玩',
    state: '已完成',
    slug: 'lianliankan-onet',
    url: 'https://example.com/lianliankan',
    content_kind: 'html',
    link_status: 'live',
  },
  {
    id: 'p2',
    learner_id: 'learner-02',
    class_id: 'demo-office-1',
    class_name: '示例办公',
    title: '四格漫画',
    note: '',
    state: '已完成',
    slug: 'comic',
    url: 'https://example.com/comic',
    content_kind: 'image',
    link_status: 'live',
  },
]

const LEARNERS = [
  { id: 'learner-01', slug: 'lijiehan', name: '李婕菡' },
  { id: 'learner-02', slug: 'liuyueyun', name: '刘玥鋆' },
]

function stubApi(opts: { works?: unknown[]; learners?: unknown[]; failTimes?: number } = {}) {
  let failures = 0
  const mock = vi.fn(async (url: string) => {
    const path = String(url)
    if (path.endsWith('/portfolios')) {
      if (failures < (opts.failTimes ?? 0)) {
        failures += 1
        return { ok: false, status: 503, json: async () => ({}) }
      }
      return { ok: true, status: 200, json: async () => opts.works ?? WORKS }
    }
    if (path.endsWith('/learners')) {
      return { ok: true, status: 200, json: async () => opts.learners ?? LEARNERS }
    }
    throw new Error(`未预期的请求：${path}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

beforeEach(() => {
  localStorage.clear()
  resetContentForTest()
  window.history.pushState({}, '', '/learning/works')
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('作品 Gallery', () => {
  it('压入页：隐藏底部导航、列出全部作品并接详情站内路径', async () => {
    stubApi()
    render(<App />)

    expect(await screen.findByText('共 2 件 · 点开卡片直接体验')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: '主导航' })).toBeNull()
    const card = await screen.findByRole('link', { name: '查看作品：连连看' })
    expect(card).toHaveAttribute('href', '/learning/works/lijiehan/lianliankan-onet')
    expect(screen.getByRole('link', { name: '查看作品：四格漫画' })).toHaveAttribute(
      'href',
      '/learning/works/liuyueyun/comic',
    )
  })

  it('不经过内容闸门：内容服务不可用时作品集照常渲染', async () => {
    const mock = stubApi()
    render(<App />)
    expect(await screen.findByText('连连看')).toBeInTheDocument()
    expect(screen.queryByText('正在加载课程内容…')).toBeNull()
    expect(mock.mock.calls.some(([url]) => String(url).includes('/content'))).toBe(false)
  })

  it('筛选写进 URL：班级 chip 追加 query 并收窄列表，初始 query 回填选中态', async () => {
    stubApi()
    render(<App />)
    await screen.findByText('连连看')

    const classGroup = screen.getByRole('group', { name: '按班级筛选' })
    fireEvent.click(within(classGroup).getByRole('button', { name: '示例办公' }))

    await waitFor(() => expect(window.location.search).toBe('?class=demo-office-1'))
    expect(screen.getByText('四格漫画')).toBeInTheDocument()
    expect(screen.queryByText('连连看')).toBeNull()
    expect(within(classGroup).getByRole('button', { name: '示例办公' })).toHaveAttribute('aria-pressed', 'true')

    const kindGroup = screen.getByRole('group', { name: '按类型筛选' })
    fireEvent.click(within(kindGroup).getByRole('button', { name: '图片' }))
    await waitFor(() => expect(window.location.search).toBe('?class=demo-office-1&kind=image'))
    expect(screen.getByText('四格漫画')).toBeInTheDocument()
  })

  it('筛选无命中：空态给清除筛选，清完恢复全部', async () => {
    stubApi()
    window.history.pushState({}, '', '/learning/works?class=demo-office-1&kind=html')
    render(<App />)

    expect(await screen.findByText('这个筛选下还没有作品')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '清除筛选' }))

    expect(await screen.findByText('连连看')).toBeInTheDocument()
    expect(window.location.search).toBe('')
  })

  it('加载失败给段内错误与重新加载，重试成功后出列表', async () => {
    stubApi({ failTimes: 1 })
    render(<App />)

    expect(await screen.findByText('作品列表暂时没加载，请稍后再试')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    expect(await screen.findByText('连连看')).toBeInTheDocument()
  })

  it('深链直达作品集：顶栏返回回学习页', async () => {
    stubApi()
    render(<App />)
    await screen.findByText('连连看')
    fireEvent.click(screen.getByRole('button', { name: '返回' }))
    await waitFor(() => expect(window.location.pathname).toBe('/learning'))
  })
})
