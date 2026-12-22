import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'

vi.mock('../../data/examples.json', () => ({
  default: [
    { course: 'vibe-coding', title: '示例游戏', note: '体验玩法', action: '试玩', url: 'https://example.org/play' },
    { course: 'vibe-coding', title: '作品介绍', note: '了解设计', action: '阅读', url: 'https://example.org/info' },
    { course: 'vibe-creating', title: '其他项目', note: '其他课程', action: '查看', url: 'https://example.org/other' },
  ],
}))

// 班级详情：正文来自宣传册静态副本，未知 slug 有回到课堂的出口
describe('班级详情页', () => {
  it('从页首跳到本课程的示例，保留各自的说明和外链', () => {
    window.history.pushState({}, '', '/classroom/vibe-coding')
    render(<App />)
    const section = screen.getByRole('region', { name: '课程示例' })
    expect(section.id).not.toBe('')
    expect(screen.getByRole('link', { name: '查看课程示例' })).toHaveAttribute('href', '#' + section.id)
    const examples = within(section)
    expect(examples.getByText('示例游戏')).toBeInTheDocument()
    expect(examples.getByText('体验玩法')).toBeInTheDocument()
    expect(examples.getByRole('link', { name: '试玩' })).toHaveAttribute('href', 'https://example.org/play')
    expect(examples.getByRole('link', { name: '阅读' })).toHaveAttribute('href', 'https://example.org/info')
    expect(examples.queryByText('其他项目')).not.toBeInTheDocument()
  })

  it('班级 slug 含免费班后缀时按课程键匹配', () => {
    window.history.pushState({}, '', '/classroom/vibe-creating-free')
    render(<App />)
    expect(screen.getByText('其他项目')).toBeInTheDocument()
    expect(screen.queryByText('示例游戏')).not.toBeInTheDocument()
  })

  it('无示例时不留空标题或跳转入口', () => {
    window.history.pushState({}, '', '/classroom/vibe-working-free')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: /AI办公班/ })).toBeInTheDocument()
    expect(screen.queryByText('课程示例')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '查看课程示例' })).not.toBeInTheDocument()
  })

  it('渲染公告正文与返回链接', () => {
    window.history.pushState({}, '', '/classroom/vibe-coding')
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: '量潮课堂AI编程招生公告' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/class@quanttide\.com/).length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /返回课堂/ })).toHaveAttribute('href', '/classroom')
    expect(screen.getByRole('link', { name: /量潮课堂Lite/ })).toHaveAttribute(
      'href',
      'https://lite.class.quanttide.com/courses/vibe-coding',
    )
    expect(screen.getByText(/第一个作品/)).toBeInTheDocument()
    expect(screen.getByText(/复用：换个壳/)).toBeInTheDocument()
    expect(screen.queryByText(/Phase 1/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '量潮模拟经营游戏' })).toHaveAttribute(
      'href',
      'https://tycoon.game.quanttide.com',
    )
  })

  it('已结束的 AI 编程班页面明确标出本期已结束', () => {
    window.history.pushState({}, '', '/classroom/vibe-coding')
    render(<App />)
    expect(screen.getByText(/本期（12 月第 1 期）报名与课程已结束/)).toBeInTheDocument()
    expect(screen.getByText(/暂停报名/)).toBeInTheDocument()
  })

  it('AI 办公班申请指向第 1 课广告对照卡', () => {
    window.history.pushState({}, '', '/classroom/vibe-working-free')
    render(<App />)
    expect(screen.getByRole('link', { name: /扒同类的广告怎么放/ })).toHaveAttribute(
      'href',
      'https://lite.class.quanttide.com/lessons/work-1-ad-teardown',
    )
    expect(screen.getAllByText(/广告对照卡/).length).toBeGreaterThan(0)
  })

  it('未知班级显示内容未找到', () => {
    window.history.pushState({}, '', '/classroom/not-a-course')
    render(<App />)
    expect(screen.getByRole('heading', { name: '内容未找到' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '返回课堂' })).toHaveAttribute('href', '/classroom')
  })
})

afterEach(cleanup)
