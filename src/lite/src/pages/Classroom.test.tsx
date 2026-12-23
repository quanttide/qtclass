import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'
import { installContent, testContent } from '../test/content'
import { setContentForTest } from '../services/content'

function groupHeadings(): (string | null)[] {
  return [...document.querySelectorAll('.groupHead')].map((el) => el.textContent)
}

function courseCards(): string[] {
  return screen
    .getAllByRole('link', { name: /课程主页$/ })
    .map((link) => link.getAttribute('aria-label') ?? '')
}

describe('课程页学年顺序', () => {
  beforeEach(() => {
    installContent()
    window.history.pushState({}, '', '/')
  })
  afterEach(cleanup)

  it('分组按学年字典 sortOrder 铺开，不跟随 /content 的课程先后', () => {
    const courses = [...testContent.courses].reverse()
    setContentForTest({ ...testContent, courses })
    render(<App />)
    expect(groupHeadings()).toEqual(['大一', '大四'])
  })

  it('字典外学年排尾降级，标题回退 key', () => {
    const extra = {
      ...testContent.courses[0],
      id: 'extra-unknown',
      sourceCourseId: 'extra-unknown',
      name: '未知学年课程',
      slug: 'extra-unknown',
      level: '研三',
      online: true,
    }
    const courses = [...testContent.courses, extra].reverse()
    setContentForTest({ ...testContent, courses })
    render(<App />)
    expect(groupHeadings()).toEqual(['大一', '大四', '研三'])
  })

  it('分组标题取学年字典 label，缺省回退 key', () => {
    const levels = testContent.levels.map((level) =>
      level.key === '大一' ? { ...level, label: '第一学年' } : level,
    )
    setContentForTest({ ...testContent, levels })
    render(<App />)
    expect(groupHeadings()).toEqual(['第一学年', '大四'])
  })

  it('大三学年的课程上线后排在 大一 之后、大四 之前', () => {
    const courses = testContent.courses
      .map((course) => (course.id === 'demo-hidden' ? { ...course, online: true } : course))
      .reverse()
    setContentForTest({ ...testContent, courses })
    render(<App />)
    expect(groupHeadings()).toEqual(['大一', '大三', '大四'])
  })

  it('同学年组内保持 /content 的课程顺序', () => {
    const courses = [...testContent.courses].reverse()
    setContentForTest({ ...testContent, courses })
    render(<App />)
    expect(courseCards()).toEqual([
      '示例写作 课程主页',
      '示例编程 课程主页',
      '示例办公 课程主页',
      '示例创意 课程主页',
      '示例实习 课程主页',
    ])
  })
})
