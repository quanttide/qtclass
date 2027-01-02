import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { installContent } from '../test/content'

// 课程主页链路：卡片进得来 → 简介/课时/示例三节 → 课程页不再出现班级区块与报名入口 → 未知名诚实提示
describe('课程主页', () => {
  beforeEach(installContent)
  afterEach(cleanup)

  it('课时按阶段分组：两段的出两段，单段的也标阶段', () => {
    window.history.pushState({}, '', '/courses/demo-create')
    render(<App />)
    const phases = document.querySelectorAll('.lessonPhase')
    expect(Array.from(phases).map((node) => node.textContent)).toEqual([
      '阶段一 · 起步',
      '阶段二 · 进阶',
    ])
    expect(document.querySelectorAll('.lessonLink').length).toBe(4)

    cleanup()
    window.history.pushState({}, '', '/courses/demo-code')
    render(<App />)
    expect(Array.from(document.querySelectorAll('.lessonPhase')).map((n) => n.textContent)).toEqual([
      '阶段一',
      '阶段二',
    ])

    cleanup()
    window.history.pushState({}, '', '/courses/demo-intern')
    render(<App />)
    expect(Array.from(document.querySelectorAll('.lessonPhase')).map((n) => n.textContent)).toEqual([
      '阶段一 · 四周',
    ])
    expect(document.querySelectorAll('.lessonLink').length).toBe(4)
  })

  it('单阶段课程也标阶段，draft 课时不对外', () => {
    for (const [slug, count] of [['/courses/demo-office', 2], ['/courses/demo-write', 2]] as const) {
      window.history.pushState({}, '', slug)
      render(<App />)
      expect(Array.from(document.querySelectorAll('.lessonPhase')).map((n) => n.textContent)).toEqual([
        '阶段一',
      ])
      expect(document.querySelectorAll('.lessonLink').length).toBe(count)
      cleanup()
    }
    window.history.pushState({}, '', '/courses/demo-office')
    render(<App />)
    expect(screen.queryByText('草稿课时')).toBeNull()
  })

  it('课时页页眉显示所属阶段', () => {
    window.history.pushState({}, '', '/lessons/create-03-three')
    render(<App />)
    expect(screen.getByText('阶段二 · 进阶')).toBeInTheDocument()
    expect(screen.getByText('示例创意 · 第 3 课')).toBeInTheDocument()
  })

  it('课程主页只留简介、课时与示例，不含班级区块与报名入口', () => {
    window.history.pushState({}, '', '/courses/demo-code')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '示例编程' })).toBeInTheDocument()
    expect(screen.getByText('课时')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /示例编程第一课/ })).toHaveAttribute(
      'href',
      '/lessons/code-01-first',
    )
    expect(document.querySelector('.classList')).toBeNull()
    expect(screen.queryByText('班级')).toBeNull()
    expect(screen.queryByText('招生中')).toBeNull()
    expect(screen.queryByRole('button', { name: /报名/ })).toBeNull()
    expect(screen.queryByText('课程介绍')).toBeNull()
  })

  it('已下线课程落到未找到', () => {
    window.history.pushState({}, '', '/courses/no-such-course')
    render(<App />)
    expect(screen.getByText('课程未找到')).toBeInTheDocument()
  })

  it('无示例的课程不出示例节，也不含班级区块', () => {
    window.history.pushState({}, '', '/courses/demo-office')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '示例办公' })).toBeInTheDocument()
    expect(screen.queryByText('班级')).toBeNull()
    expect(screen.queryByText('开班')).toBeNull()
    expect(screen.queryByRole('button', { name: /报名/ })).toBeNull()
    expect(screen.queryByText('示例')).toBeNull()
  })

  it('官方示例两条只在有示例的课程出现', () => {
    window.history.pushState({}, '', '/courses/demo-code')
    render(<App />)
    expect(screen.getByText('示例')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /试玩游戏/ })).toHaveAttribute(
      'href',
      'https://demo.example.com/game',
    )
    expect(screen.getByRole('link', { name: /查看宣传页/ })).toHaveAttribute(
      'href',
      'https://demo.example.com/catalog',
    )
  })

  it('进行中班级的课程主页只渲染课时，不渲染班级分组', () => {
    window.history.pushState({}, '', '/courses/demo-intern')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '示例实习' })).toBeInTheDocument()
    expect(screen.queryByText('进行中')).toBeNull()
    expect(screen.queryByText('组织与晋升')).toBeNull()
    expect(screen.queryByText('交作业')).toBeNull()
    const lessons = screen.getAllByRole('link', { name: /第[一二三四]周/ }).map((n) => n.textContent)
    expect(lessons.map((name) => name?.slice(0, 3))).toEqual(['第一周', '第二周', '第三周', '第四周'])
  })

  it('未知课程回课堂', () => {
    window.history.pushState({}, '', '/courses/no-such')
    render(<App />)
    expect(screen.getByText('课程未找到')).toBeInTheDocument()
  })
})
