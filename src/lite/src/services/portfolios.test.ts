import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  listPortfolios,
  parsePortfolio,
  resolveBases,
  getPortfolio,
  type Portfolio,
} from './portfolios'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('resolveBases 基址选择', () => {
  it('默认走 qtclass 同源基址并推导学习云基址', () => {
    const b = resolveBases({ QTCLASS_API_BASE_URL: 'https://api.quanttide.com/qtclass/' })
    expect(b.qtclass).toBe('https://api.quanttide.com/qtclass')
    expect(b.learn).toBe('https://api.quanttide.com/qtcloud-learn')
    expect(b.directLearn).toBe(false)
  })

  it('注入 QTCLOUD_LEARN_API_BASE_URL 时切直连降级', () => {
    const b = resolveBases({
      QTCLASS_API_BASE_URL: 'https://api.quanttide.com/qtclass',
      QTCLOUD_LEARN_API_BASE_URL: 'https://learn.example.com/qtcloud-learn/',
    })
    expect(b.directLearn).toBe(true)
    expect(b.learn).toBe('https://learn.example.com/qtcloud-learn')
  })

  it('缺省时 qtclass 与学习云都退回本地同源基址', () => {
    const b = resolveBases({})
    expect(b.qtclass).toBe('http://localhost:8080')
    expect(b.learn).toBe('http://localhost:8080/qtcloud-learn')
    expect(b.directLearn).toBe(false)
  })
})

describe('parsePortfolio snake→camel 映射', () => {
  it('映射全字段并给默认值', () => {
    const p = parsePortfolio({
      id: 'a1',
      learner_id: 'learner-01',
      class_id: 'ai-programming-1',
      class_name: 'AI编程班',
      title: '连连看',
      note: '小游戏',
      state: '已完成',
      slug: 'lianliankan-onet',
      hosted_url: 'https://x/content/index.html',
      content_kind: 'html',
      entry_path: 'index.html',
      link_status: 'unknown',
      url: 'https://example.com/src',
    }) as Portfolio
    expect(p).toMatchObject({
      id: 'a1',
      learnerId: 'learner-01',
      classId: 'ai-programming-1',
      className: 'AI编程班',
      title: '连连看',
      slug: 'lianliankan-onet',
      hostedUrl: 'https://x/content/index.html',
      contentKind: 'html',
      entryPath: 'index.html',
      linkStatus: 'unknown',
      url: 'https://example.com/src',
    })
  })

  it('缺 class_name 退回 class_id，空可选字段为 undefined', () => {
    const p = parsePortfolio({ id: 'x', class_id: 'c1', title: 't', url: 'u' })
    expect(p.className).toBe('c1')
    expect(p.slug).toBeUndefined()
    expect(p.hostedUrl).toBeUndefined()
  })
})

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('listPortfolios', () => {
  it('直连模式拉 /artifacts 并 join 学员目录补 slug', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/artifacts')) {
        return jsonResponse([
          { id: 'a1', learner_id: 'learner-01', class_id: 'c1', class_name: 'AI编程班', title: '连连看', slug: 'work-1', url: 'u' },
        ])
      }
      if (url.endsWith('/learners')) {
        return jsonResponse([{ id: 'learner-01', slug: 'lijiehan', name: '李婕菡' }])
      }
      return new Response('nf', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('QTCLOUD_LEARN_API_BASE_URL', 'https://learn.example.com/qtcloud-learn')

    const rows = await listPortfolios()
    expect(rows).toHaveLength(1)
    expect(rows[0].learnerSlug).toBe('lijiehan')
    expect(rows[0].learnerName).toBe('李婕菡')
    const firstCall = (fetchMock.mock.calls as unknown[][])[0]?.[0]
    expect(String(firstCall ?? '')).toBe('https://learn.example.com/qtcloud-learn/artifacts')
  })

  it('学员目录失败不致命，作品仍返回但无 learnerSlug', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/portfolios')) {
        // qtclass 默认模式作品列表
        return jsonResponse([{ id: 'a1', learner_id: 'learner-01', class_id: 'c1', title: 't', url: 'u' }])
      }
      if (url.endsWith('/learners')) return new Response('err', { status: 500 })
      return new Response('nf', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('QTCLASS_API_BASE_URL', 'https://api.quanttide.com/qtclass')
    vi.stubEnv('QTCLOUD_LEARN_API_BASE_URL', '')

    const rows = await listPortfolios()
    expect(rows).toHaveLength(1)
    expect(rows[0].learnerSlug).toBeUndefined()
  })
})

describe('getPortfolio', () => {
  it('请求两级 slug 档案并映射', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        id: 'a1',
        learner_id: 'learner-01',
        class_id: 'c1',
        title: '连连看',
        slug: 'lianliankan-onet',
        url: 'u',
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('QTCLASS_API_BASE_URL', 'https://api.quanttide.com/qtclass')
    vi.stubEnv('QTCLOUD_LEARN_API_BASE_URL', '')

    const p = await getPortfolio('lijiehan', 'lianliankan-onet')
    expect(p.slug).toBe('lianliankan-onet')
    const firstCall = (fetchMock.mock.calls as unknown[][])[0]?.[0]
    expect(String(firstCall ?? '')).toBe(
      'https://api.quanttide.com/qtclass/learners/lijiehan/portfolios/lianliankan-onet',
    )
  })
})
