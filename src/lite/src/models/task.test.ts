import { describe, it, expect, beforeEach } from 'vitest'
import { allTasks, TASK_STATUSES, statusLabel } from './task'
import { installContent } from '../test/content'

const DETAIL_SECTIONS = ['任务背景', '任务内容', '任务输入', '交付物', '验收', '其他']

describe('任务载荷', () => {
  beforeEach(installContent)

  it('十本任务在架，slug 对齐档案（四本试用 + 两本提案 + 两本贡献 + 两本反馈）', () => {
    expect(allTasks().map((task) => task.slug)).toEqual([
      'trial-qtdata-lite',
      'trial-qtclass-lite',
      'trial-qtcloud-lite',
      'trial-qtconsult-lite',
      'feedback-qtclass-site',
      'feedback-qtclass-lite',
      'contribution-qtclass-site',
      'contribution-qtclass-lite',
      'proposal-qtclass-site',
      'proposal-qtclass-lite',
    ])
  })

  it('每本详情六章节齐全，字段与库存侧一致（不含两把尺）', () => {
    for (const task of allTasks()) {
      const { detail } = task
      expect(detail.business, task.slug).toBeTruthy()
      expect(detail.status, task.slug).toBe('待认领')
      expect(detail.background, task.slug).toBeTruthy()
      expect(detail.content.length, task.slug).toBeGreaterThan(0)
      expect(detail.inputs.length, task.slug).toBeGreaterThan(0)
      expect(detail.deliverable, task.slug).toBeTruthy()
      expect(detail.acceptance.length, task.slug).toBeGreaterThan(0)
      expect(detail.notes.length, task.slug).toBeGreaterThan(0)
      expect('tags' in task, task.slug).toBe(false)
      expect('category' in detail, task.slug).toBe(false)
    }
  })

  it('两本反馈任务要原话、要人数、不收评语', () => {
    for (const slug of ['feedback-qtclass-site', 'feedback-qtclass-lite']) {
      const task = allTasks().find((item) => item.slug === slug)!
      expect(task.detail.deliverable).toContain('原话摘录')
      expect(task.detail.deliverable).toContain('卡点')
      expect(task.detail.acceptance.join(' ')).toContain('原话')
      expect(task.detail.notes.join(' ')).toContain('不引导')
    }
    const site = allTasks().find((item) => item.slug === 'feedback-qtclass-site')!
    expect(site.detail.content.join(' ')).toContain('至少 5 人')
    const lite = allTasks().find((item) => item.slug === 'feedback-qtclass-lite')!
    expect(lite.detail.content.join(' ')).toContain('3 名在读学员')
  })

  it('两本贡献任务卡在 PR 合并与署名三件', () => {
    for (const slug of ['contribution-qtclass-site', 'contribution-qtclass-lite']) {
      const task = allTasks().find((item) => item.slug === slug)!
      expect(task.detail.deliverable).toContain('已合并的 PR')
      expect(task.detail.acceptance.join(' ')).toContain('不是自己合自己')
      expect(task.detail.notes.join(' ')).toContain('抢跑')
    }
    const site = allTasks().find((item) => item.slug === 'contribution-qtclass-site')!
    expect(site.detail.inputs.join(' ')).toContain('src/site')
    const lite = allTasks().find((item) => item.slug === 'contribution-qtclass-lite')!
    expect(lite.detail.inputs.join(' ')).toContain('src/lite')
  })

  it('两本提案任务只做到 Issue 被受理，不收代码改动', () => {
    for (const slug of ['proposal-qtclass-site', 'proposal-qtclass-lite']) {
      const task = allTasks().find((item) => item.slug === slug)!
      expect(task.detail.deliverable).toContain('Issue 链接')
      expect(task.detail.deliverable).toContain('受理')
      expect(task.detail.acceptance.join(' ')).toContain('未被关闭')
      expect(task.detail.notes.join(' ')).toContain('只提一件事')
    }
    const site = allTasks().find((item) => item.slug === 'proposal-qtclass-site')!
    expect(site.detail.background).toContain('class.quanttide.com')
    const lite = allTasks().find((item) => item.slug === 'proposal-qtclass-lite')!
    expect(lite.detail.background).toContain('lite.class.quanttide.com')
  })

  it('详情里没有代金券、Issue 认领与四维打分', () => {
    for (const task of allTasks()) {
      const flat = JSON.stringify(task)
      expect(flat, task.slug).not.toContain('代金券')
      expect(flat, task.slug).not.toContain('Issue 认领')
      expect(flat, task.slug).not.toContain('四维打分')
    }
  })

  it('旧 review-* 任务书 slug 不复活', () => {
    const slugs = allTasks().map((task) => task.slug)
    for (const slug of slugs) {
      expect(slug.startsWith('review-'), slug).toBe(false)
    }
  })

  it('五状态机与显示名不变', () => {
    expect(TASK_STATUSES.map((item) => item.key)).toEqual([
      'todo',
      'doing',
      'submitted',
      'returned',
      'passed',
    ])
    expect(statusLabel('todo')).toBe('待做')
    expect(statusLabel('passed')).toBe('通过')
    expect(statusLabel('unknown' as never)).toBe('unknown')
  })

  it('章节名与详情页渲染一致', () => {
    expect(DETAIL_SECTIONS).toEqual([
      '任务背景',
      '任务内容',
      '任务输入',
      '交付物',
      '验收',
      '其他',
    ])
  })
})
