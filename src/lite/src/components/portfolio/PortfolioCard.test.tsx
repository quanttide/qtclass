import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router-dom'
import PortfolioCard from './PortfolioCard'
import { portfolioDetailPath } from './portfolioRoutes'
import type { Portfolio } from '../../services/portfolios'

function work(over: Partial<Portfolio> = {}): Portfolio {
  return {
    id: 'a1',
    learnerId: 'learner-01',
    classId: 'c1',
    className: 'AI编程班',
    title: '连连看',
    note: '',
    state: '已完成',
    url: 'https://example.com/origin',
    learnerSlug: 'lijiehan',
    slug: 'lianliankan-onet',
    contentKind: 'html',
    ...over,
  }
}

function renderCard(w: Portfolio) {
  return render(
    <MemoryRouter>
      <PortfolioCard work={w} />
    </MemoryRouter>,
  )
}

describe('portfolioDetailPath', () => {
  it('两级 slug 齐全生成站内压入路径（编码）', () => {
    expect(portfolioDetailPath(work())).toBe('/learning/works/lijiehan/lianliankan-onet')
    expect(portfolioDetailPath(work({ learnerSlug: 'li yue', slug: 'a b' }))).toBe(
      '/learning/works/li%20yue/a%20b',
    )
  })
  it('缺 slug 返回 undefined（走外链）', () => {
    expect(portfolioDetailPath(work({ slug: undefined }))).toBeUndefined()
    expect(portfolioDetailPath(work({ learnerSlug: undefined }))).toBeUndefined()
  })
})

describe('PortfolioCard', () => {
  it('有 slug：渲染为站内 Link，含标题/班级/类型/状态', () => {
    const { container } = renderCard(work())
    const link = screen.getByRole('link', { name: /查看作品：连连看/ })
    expect(link.getAttribute('href')).toBe('/learning/works/lijiehan/lianliankan-onet')
    expect(container.textContent).toContain('AI编程班')
    expect(container.textContent).toContain('已完成')
    expect(screen.getByText('可互动')).toBeInTheDocument()
    expect(screen.getByText('查看作品 →')).toBeInTheDocument()
  })

  it('图片类型显示“图片”标签', () => {
    renderCard(work({ contentKind: 'image' }))
    expect(screen.getByText('图片')).toBeInTheDocument()
  })

  it('dead 状态显示“已失效”', () => {
    renderCard(work({ linkStatus: 'dead' }))
    expect(screen.getByText('已失效')).toBeInTheDocument()
  })

  it('缺 slug：渲染为新标签外链并使用原始 url', () => {
    renderCard(work({ slug: undefined }))
    const anchor = screen.getByRole('link', { name: /在新标签打开原始出处：连连看/ })
    expect(anchor).toHaveAttribute('href', 'https://example.com/origin')
    expect(anchor).toHaveAttribute('target', '_blank')
    expect(screen.getByText('前往原始出处 →')).toBeInTheDocument()
  })

  it('有 note 时展示备注', () => {
    renderCard(work({ note: '三关可玩' }))
    expect(screen.getByText('三关可玩')).toBeInTheDocument()
  })
})
