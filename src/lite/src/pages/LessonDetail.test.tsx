import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { installContent } from '../test/content'

// 课时链路：课堂页出入口 → 课时详情按 name 取到 → 未知名诚实提示
describe('课时详情', () => {
  beforeEach(installContent)
  afterEach(cleanup)

  it('课堂页AI编程卡导航到课程主页', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    const link = screen.getByRole('link', { name: 'AI编程 课程主页' })
    expect(link).toHaveAttribute('href', '/courses/vibe-coding')
  })

  it('课时详情渲染页眉与分步正文', () => {
    window.history.pushState({}, '', '/lessons/hello-world')
    render(<App />)
    expect(screen.getByText('AI编程 · 第 1 课')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: '做出你的第一个游戏' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '打开 WorkBuddy' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '发给朋友，玩两局' })).toBeInTheDocument()
    // 一键复制的指令原样可见（复制框与「做完你会看到」各出现一次），学员不手打
    expect(
      screen.getAllByText('tycoon.game.quanttide.com 照着这个做一遍并且上线').length,
    ).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: '复制这句话' }).length).toBeGreaterThan(0)
    // 对照图取自 public/lessons/
    expect(screen.getByRole('img', { name: '串串摊游戏首页对照图' })).toHaveAttribute(
      'src',
      '/lessons/hello-world/game-preview.png',
    )
  })

  it('通识三门每个已发布课时都以一步收敛收口：整理设计、排册、重排分镜，或把作品交出去', async () => {
    const { allLessons } = await import('../models/lesson')
    const published = allLessons().filter(
      (item) => item.status === 'published' && ['AI创意', 'AI办公', 'AI编程'].includes(item.course),
    )
    expect(published.length).toBeGreaterThan(0)
    for (const item of published) {
      const titles = item.steps.map((step) => step.title)
      expect(
        // 收口动作按课的实际措辞认：前三门是「整理设计」，AI创意 3 是「改一轮重发」，
        // 2.1 是「拼成四格」、2.2 是「补上自己的经历」、2.3 是「校正改一轮重发」
        titles.some((title) =>
          /整理设计|整理简报|排册|重排分镜|收焦点|改一轮|拼成四格|补上自己的经历/.test(title),
        ),
        `${item.name} 缺收敛步骤：${titles.join(' / ')}`,
      ).toBe(true)
    }
  })

  it('AI创意六课时按课程云顺序：第 1、2、3 课之后接阶段 2 的 2.1／2.2／2.3', async () => {
    const { publishedLessonsOf } = await import('../models/lesson')
    const items = publishedLessonsOf('AI创意')
    expect(items.map((item) => item.name)).toEqual([
      'creative-comic',
      'creative-hello-world',
      'creative-readers',
      'creative-stage2-1-show-not-tell',
      'creative-stage2-2-emotion-variants',
      'creative-stage2-3-external-check',
    ])
    expect(items.map((item) => item.kicker)).toEqual([
      'AI创意 · 第 1 课',
      'AI创意 · 第 2 课',
      'AI创意 · 第 3 课',
      'AI创意 · 第 2.1 课',
      'AI创意 · 第 2.2 课',
      'AI创意 · 第 2.3 课',
    ])
  })

  it('生产实习课时：第一周四份测评、第四周外部反馈', () => {
    window.history.pushState({}, '', '/lessons/production-internship-first-tasks')
    render(<App />)
    expect(screen.getByText('生产实习 · 第 1 周')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '领任务：四个测评是必做，不是四选一' })).toBeInTheDocument()
    expect(screen.getAllByText(/lite\.consult\.cloud\.quanttide\.com/).length).toBeGreaterThan(0)
    expect(screen.getByText('交：飞书在线表单，一两句话')).toBeInTheDocument()

    cleanup()
    window.history.pushState({}, '', '/lessons/production-internship-week4-feedback')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '第四周：找陌生人替我们走一遍' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '记原话，不记评语' })).toBeInTheDocument()
  })

  it('未知课时回课堂', () => {
    window.history.pushState({}, '', '/lessons/no-such')
    render(<App />)
    expect(screen.getByText('课时未找到')).toBeInTheDocument()
  })

  it('通识四门加生产实习都进课程主页，按分级展示并标已上线', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    // 分级标题 + 五张卡整体可点进课程主页；课时列表在课程主页，不在卡片上
    expect(screen.getByRole('heading', { level: 2, name: '通识课程 · 大一' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /课程主页/ })).toHaveLength(5)
    expect(screen.getAllByText('已上线')).toHaveLength(5)
    expect(screen.getByRole('heading', { level: 2, name: '职业课程 · 大四' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '生产实习 课程主页' })).toHaveAttribute(
      'href',
      '/courses/production-internship',
    )
    // 卡片只留课名、一句简介与一行班级状态：目标用户、模块标签、报名条件都已撤
    expect(screen.queryByText(/报名条件/)).toBeNull()
    expect(document.querySelectorAll('.moduleList').length).toBe(0)
    expect(screen.getByText(/免费 3~5 名/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'AI创意 课程主页' })).toHaveAttribute(
      'href',
      '/courses/vibe-creating',
    )
    expect(screen.getByRole('link', { name: 'AI办公 课程主页' })).toHaveAttribute(
      'href',
      '/courses/vibe-working',
    )
    expect(screen.getByRole('link', { name: 'AI编程 课程主页' })).toHaveAttribute(
      'href',
      '/courses/vibe-coding',
    )
    expect(screen.getByRole('link', { name: 'AI写作 课程主页' })).toHaveAttribute(
      'href',
      '/courses/vibe-writing',
    )
  })

  it('AI办公课时渲染页眉与一键复制指令', () => {
    window.history.pushState({}, '', '/lessons/work-hello-world')
    render(<App />)
    expect(screen.getByText('AI办公 · 第 1 课')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: '总裁查岗：一句话摸清家底' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '打开工具，粘贴下面这句话' })).toBeInTheDocument()
    expect(
      screen.getAllByText(/tycoon\.game\.quanttide\.com 能不能打开/).length,
    ).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: '复制这句话' }).length).toBeGreaterThan(0)
  })

  it('AI创意课时第 3 步给出可复制的生成指令', () => {
    window.history.pushState({}, '', '/lessons/creative-hello-world')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '关键格 · 用 AI 生成你的第一张图' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '复制这句话，发给元宝' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '复制这句话' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/用刚才那段提示词，直接生成一张图片/).length).toBeGreaterThan(0)
  })

  it('AI创意课时1 完整制作漫画，五步可复制', () => {
    window.history.pushState({}, '', '/lessons/creative-comic')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '完整制作你的第一部漫画' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '出漫画分镜脚本：4 页 10 格' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '文字瘦身：图不能靠文字讲故事' })).toBeInTheDocument()
    expect(screen.getAllByText(/漫画分镜脚本，大概 4 页 10 格/).length).toBeGreaterThan(0)
  })

  it('领域课程已移到 qtcloud-course 的课程清单，学员端不出现', () => {
    window.history.pushState({}, '', '/')
    render(<App />)

    for (const moved of ['知识工作', '大数据导论', '数据工程']) {
      expect(screen.queryByText(moved)).toBeNull()
    }
  })

  it('课堂页上架课程顺序：AI创意 → AI办公 → AI编程 → AI写作', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    const cards = screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)
    expect(cards).toEqual(['AI创意', 'AI办公', 'AI编程', 'AI写作', '生产实习'])
  })

  it('首课只有下一课入口，末课只有上一课入口', () => {
    window.history.pushState({}, '', '/lessons/hello-world')
    render(<App />)
    expect(screen.getByRole('link', { name: /下一课/ })).toHaveAttribute(
      'href',
      '/lessons/lesson-2-coffee-shop',
    )
    expect(screen.queryByRole('link', { name: /上一课/ })).toBeNull()
    cleanup()

    // 第一章收官接第二章开篇：lesson-4 的下一课是第二章第 1 课
    window.history.pushState({}, '', '/lessons/lesson-4-publish')
    render(<App />)
    expect(screen.getByRole('link', { name: /下一课/ })).toHaveAttribute(
      'href',
      '/lessons/lesson-5-store-dashboard',
    )
    cleanup()

    window.history.pushState({}, '', '/lessons/lesson-5-store-dashboard')
    render(<App />)
    expect(screen.getByRole('link', { name: /上一课/ })).toHaveAttribute(
      'href',
      '/lessons/lesson-4-publish',
    )
    expect(screen.queryByRole('link', { name: /下一课/ })).toBeNull()
  })

  it('第二章第 1 课渲染页眉与分步正文', () => {
    window.history.pushState({}, '', '/lessons/lesson-5-store-dashboard')
    render(<App />)
    expect(screen.getByText('AI编程 · 第二章 · 第 1 课')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: '从游戏出发，做一个真实的门店经营看板' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '复制这句话，粘贴进去' })).toBeInTheDocument()
    // 一键复制的指令原样可见，学员不手打
    expect(
      screen.getAllByText(/把我做的咖啡店游戏，改成一个真实的门店经营看板/).length,
    ).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: '复制这句话' }).length).toBeGreaterThan(0)
  })
})
