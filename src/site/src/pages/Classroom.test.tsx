import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'

// 课堂页：三个标准班在上，G/B 定制合作在下
describe('课堂页招生卡片', () => {
  it('渲染三个班与两类定制', () => {
    window.history.pushState({}, '', '/classroom')
    render(<App />)
    expect(screen.getByText('AI 编程班')).toBeInTheDocument()
    expect(screen.getByText('AI 创意班')).toBeInTheDocument()
    expect(screen.getByText('AI 办公班')).toBeInTheDocument()
    expect(screen.getByText('G 端 · 校企合作')).toBeInTheDocument()
    expect(screen.getByText('B 端 · 企业定制')).toBeInTheDocument()
  })

  it('课程卡链到对应详情页', () => {
    window.history.pushState({}, '', '/classroom')
    render(<App />)
    expect(screen.getByRole('link', { name: /AI 编程班/ })).toHaveAttribute(
      'href',
      '/classroom/vibe-coding',
    )
    expect(screen.getByRole('link', { name: /AI 创意班/ })).toHaveAttribute(
      'href',
      '/classroom/vibe-creating-free',
    )
    expect(screen.getByRole('link', { name: /AI 办公班/ })).toHaveAttribute(
      'href',
      '/classroom/vibe-working-free',
    )
  })

  it('定制合作走邮件洽谈', () => {
    window.history.pushState({}, '', '/classroom')
    render(<App />)
    expect(screen.getByRole('link', { name: /G 端 · 校企合作/ })).toHaveAttribute(
      'href',
      'mailto:class@quanttide.com',
    )
    expect(screen.getByRole('link', { name: /B 端 · 企业定制/ })).toHaveAttribute(
      'href',
      'mailto:class@quanttide.com',
    )
  })
})

afterEach(cleanup)
