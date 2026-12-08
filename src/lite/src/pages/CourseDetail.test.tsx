import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { installContent } from '../test/content'

// 课程主页链路：卡片进得来 → 介绍/课时/班级三节都在 → 未开班不出班级节 → 未知名诚实提示
describe('课程主页', () => {
  beforeEach(installContent)
  afterEach(cleanup)

  it('课时按 Phase 分组：两段的出两段，单段的也标 Phase 1', () => {
    window.history.pushState({}, '', '/courses/vibe-creating')
    render(<App />)
    const phases = document.querySelectorAll('.lessonPhase')
    expect(Array.from(phases).map((node) => node.textContent)).toEqual([
      'Phase 1 · 把小说变成漫画',
      'Phase 2 · 自己从头讲',
    ])
    // 阶段头不抢课时名：两段各三课，课时链接仍是六个
    expect(document.querySelectorAll('.lessonLink').length).toBe(6)

    cleanup()
    window.history.pushState({}, '', '/courses/vibe-coding')
    render(<App />)
    expect(Array.from(document.querySelectorAll('.lessonPhase')).map((n) => n.textContent)).toEqual([
      'Phase 1',
      'Phase 2',
    ])

    cleanup()
    window.history.pushState({}, '', '/courses/production-internship')
    render(<App />)
    expect(Array.from(document.querySelectorAll('.lessonPhase')).map((n) => n.textContent)).toEqual([
      'Phase 1 · 四周',
    ])
    expect(document.querySelectorAll('.lessonLink').length).toBe(4)
  })

  it('单阶段课程也标 Phase 1：AI办公、AI写作都没漏', () => {
    // AI办公有六节课时文件，其中「总裁查岗」还是 draft，列表只出已发布的五课
    for (const [slug, count] of [['/courses/vibe-working', 5], ['/courses/vibe-writing', 5]] as const) {
      window.history.pushState({}, '', slug)
      render(<App />)
      expect(Array.from(document.querySelectorAll('.lessonPhase')).map((n) => n.textContent)).toEqual([
        'Phase 1',
      ])
      expect(document.querySelectorAll('.lessonLink').length).toBe(count)
      cleanup()
    }
  })

  it('课时页页眉显示所属阶段', () => {
    window.history.pushState({}, '', '/lessons/creative-stage2-2-emotion-variants')
    render(<App />)
    expect(screen.getByText('Phase 2 · 自己从头讲')).toBeInTheDocument()
    expect(screen.getByText('AI创意 · 第 2.2 课')).toBeInTheDocument()
  })

  it('招生中班级渲染课时与班级五件套', () => {
    window.history.pushState({}, '', '/courses/vibe-coding')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'AI编程' })).toBeInTheDocument()
    expect(screen.getByText('课时')).toBeInTheDocument()
    expect(screen.getByText('班级')).toBeInTheDocument()
    // 课时入口从课堂卡片移来这里
    expect(screen.getByRole('link', { name: /做出你的第一个游戏/ })).toHaveAttribute(
      'href',
      '/lessons/hello-world',
    )
    // 招生中（AI编程）：状态、限额、窗口、报名条件与入口俱全
    expect(screen.getByRole('heading', { level: 2, name: '首期' })).toBeInTheDocument()
    expect(screen.getByText('招生中')).toBeInTheDocument()
    expect(screen.getByText(/免费 3~5 名/)).toBeInTheDocument()
    expect(screen.queryByText('开班')).toBeNull()
    expect(screen.getByText(/11 月 23 日起开放/)).toBeInTheDocument()
    // 报名条件不再上卡：目标用户、模块标签、报名条件都从卡片撤掉
    expect(screen.queryByText(/报名条件/)).toBeNull()
    expect(screen.queryByText(/按第 1 课交成品/)).toBeNull()
    expect(screen.queryByText('课程介绍')).toBeNull()
    expect(screen.getByRole('link', { name: /发邮件报名/ })).toHaveAttribute(
      'href',
      'mailto:class@quanttide.cn',
    )
  })

  it('已下线课程落到未找到', () => {
    window.history.pushState({}, '', '/courses/vibe-teaching')
    render(<App />)
    expect(screen.getByText('课程未找到')).toBeInTheDocument()
  })

  it('招生中班级无事实字段时只出状态与入口', () => {
    window.history.pushState({}, '', '/courses/vibe-working')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'AI办公' })).toBeInTheDocument()
    expect(screen.getByText('招生中')).toBeInTheDocument()
    expect(screen.getByText('开班')).toBeInTheDocument()
    expect(screen.getByText('11 月 27 日')).toBeInTheDocument()
    const signup = screen.getByRole('link', { name: /发邮件报名/ })
    expect(signup).toHaveAttribute('href', 'mailto:class@quanttide.cn')
    expect(screen.queryByText('示例')).toBeNull()
  })

  it('官方示例两条只在有示例的课程出现', () => {
    window.history.pushState({}, '', '/courses/vibe-coding')
    render(<App />)
    expect(screen.getByText('示例')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /试玩游戏/ })).toHaveAttribute(
      'href',
      'https://tycoon.game.quanttide.com',
    )
    expect(screen.getByRole('link', { name: /查看宣传册/ })).toHaveAttribute(
      'href',
      'https://game.quanttide.com/tycoon',
    )
  })

  it('进行中班级渲染学习管理分组：组织与晋升、结课与证明、交作业', () => {
    window.history.pushState({}, '', '/courses/production-internship')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '生产实习' })).toBeInTheDocument()
    expect(screen.getByText('进行中')).toBeInTheDocument()
    expect(screen.getByText('11 月 30 日')).toBeInTheDocument()
    expect(screen.getByText('组织与晋升')).toBeInTheDocument()
    expect(screen.getByText(/有意向加入实训基地的同学 → 班委 → 实训基地/)).toBeInTheDocument()
    expect(screen.getByText('结课与证明')).toBeInTheDocument()
    expect(screen.getByText('交作业')).toBeInTheDocument()
    expect(screen.getByText(/一两句话也行/)).toBeInTheDocument()
    // 四周各一课，按周序排列；第二大脑课时已移除
    const lessons = screen.getAllByRole('link', { name: /第[一二三四]周/ }).map((n) => n.textContent)
    expect(lessons.map((name) => name?.slice(0, 3))).toEqual(['第一周', '第二周', '第三周', '第四周'])
    expect(screen.queryByText(/第二大脑/)).toBeNull()
    expect(screen.getByText('课程安排（四周一个 Phase）')).toBeInTheDocument()
    expect(screen.getByText(/第 3 周 贡献/)).toBeInTheDocument()
  })

  it('未知课程回课堂', () => {
    window.history.pushState({}, '', '/courses/no-such')
    render(<App />)
    expect(screen.getByText('课程未找到')).toBeInTheDocument()
  })
})
