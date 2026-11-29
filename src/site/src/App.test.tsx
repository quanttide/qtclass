import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from './App'

// 冒烟：首页、课堂、班级详情、实践必须渲染出内容，未知路由回首页。白屏会在这里失败
describe('页面渲染冒烟', () => {
  const routes = [
    { path: '/', text: /浙江理工大学/ },
    { path: '/classroom', text: 'AI 编程班' },
    { path: '/classroom/vibe-coding', text: /量潮课堂AI编程招生公告/ },
    { path: '/practice', text: /实践模式/ },
  ]

  for (const { path, text } of routes) {
    it(`渲染 ${path}`, () => {
      window.history.pushState({}, '', path)
      render(<App />)
      expect(screen.getAllByText(text).length).toBeGreaterThan(0)
    })
  }

  it('未知路径重定向到首页', () => {
    window.history.pushState({}, '', '/whatever')
    render(<App />)
    expect(screen.getAllByText(/浙江理工大学/).length).toBeGreaterThan(0)
  })

  it('旧价格页跳转到课堂', () => {
    window.history.pushState({}, '', '/prices')
    render(<App />)
    expect(screen.getAllByText('AI 编程班').length).toBeGreaterThan(0)
  })

  it('首页不渲染元数据', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(screen.queryByText(/^title:/)).toBeNull()
    expect(screen.queryByText(/^description:/)).toBeNull()
  })

  it('导航只有首页、课堂、实践，不再放 Lite 与 Studio', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    const nav = within(screen.getByRole('navigation'))
    expect(nav.getByRole('link', { name: '首页' })).toHaveAttribute('href', '/')
    expect(nav.getByRole('link', { name: '课堂' })).toHaveAttribute('href', '/classroom')
    expect(nav.getByRole('link', { name: '实践' })).toHaveAttribute('href', '/practice')
    expect(nav.queryByRole('link', { name: 'Lite' })).toBeNull()
    expect(nav.queryByRole('link', { name: 'Studio' })).toBeNull()
  })
})

afterEach(cleanup)
