import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { installContent } from '../test/content'
import { LEARN_API_BASE_URL } from '../services/content'

const USERINFO = { sub: 'sub-1', username: 'zhangsan', email: 'zhangsan@example.com', nickname: '张三' }
const ENROLL_URL = `${LEARN_API_BASE_URL}/classes/demo-programming-1/enrollments`

function stubApi(handlers: { enrollments?: unknown[] }) {
  const mock = vi.fn(async (url: string) => {
    const path = String(url)
    if (path.endsWith('/userinfo')) {
      return { ok: true, status: 200, json: async () => USERINFO }
    }
    if (path.endsWith('/enrollments')) {
      return { ok: true, status: 200, json: async () => ({ enrollments: handlers.enrollments ?? [] }) }
    }
    throw new Error(`未预期的请求：${path}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

function login() {
  localStorage.setItem('quanttide-auth-jwt', 'fake-token')
}

beforeEach(() => {
  localStorage.clear()
  installContent()
  window.history.pushState({}, '', '/courses/demo-code')
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// 报名入口已迁到学习页（按班级列）；课程详情页只留简介、课时与示例，不再有班级区块与报名动作。
describe('课程详情页不再承载报名', () => {
  it('未登录：无班级区块、无报名按钮，不请求报名接口', async () => {
    const mock = stubApi({})
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: '示例编程' })).toBeInTheDocument()
    expect(document.querySelector('.classList')).toBeNull()
    expect(screen.queryByRole('button', { name: /报名/ })).toBeNull()
    expect(screen.queryByText('班级')).toBeNull()
    expect(mock.mock.calls.some(([url]) => String(url) === ENROLL_URL)).toBe(false)
  })

  it('已登录且已报名：课程页仍不显示班级区块与「已报名」', async () => {
    login()
    const mock = stubApi({ enrollments: [{ id: 'demo-programming-1:lea-1', classId: 'demo-programming-1', createdAt: '2026-12-01T00:00:00Z' }] })
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: '示例编程' })).toBeInTheDocument()
    await waitFor(() =>
      expect(mock.mock.calls.some(([url]) => String(url).endsWith('/enrollments'))).toBe(true),
    )
    expect(screen.queryByText('已报名')).toBeNull()
    expect(screen.queryByRole('button', { name: /报名/ })).toBeNull()
  })
})
