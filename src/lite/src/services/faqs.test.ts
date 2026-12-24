import { describe, it, expect, afterEach, vi } from 'vitest'
import { FaqError, listFaqs, parseFaqs, supportApiBase } from './faqs'

function stubFetch(response: { ok: boolean; status?: number; body?: unknown }) {
  const mock = vi.fn(
    async () =>
      new Response(JSON.stringify(response.body ?? []), {
        status: response.status ?? (response.ok ? 200 : 500),
        headers: { 'Content-Type': 'application/json' },
      }),
  )
  vi.stubGlobal('fetch', mock)
  return mock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('常见问题服务', () => {
  it('默认请求生产支持域公开读口，不带令牌，只留学员字段', async () => {
    const mock = stubFetch({
      ok: true,
      body: [
        {
          slug: 'homework-submit-link',
          question: '作业怎么提交？有问题怎么备注？',
          answer: '把作业链接直接发到班级群里；有问题也直接在该群里备注。',
          conditions: [{ when: '链接打不开', answer: '先确认链接可以访问' }],
          basis: '内部依据',
          sources: [{ type: '渠道对话', ref: '某群 2026-12-24' }],
          confidence: '未确认',
          published: true,
        },
      ],
    })

    const faqs = await listFaqs()

    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.quanttide.com/qtcloud-support/faqs')
    expect(supportApiBase()).toBe('https://api.quanttide.com/qtcloud-support')
    expect((init.headers as Record<string, string>).Accept).toBe('application/json')
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined()
    expect(faqs).toEqual([
      {
        slug: 'homework-submit-link',
        question: '作业怎么提交？有问题怎么备注？',
        answer: '把作业链接直接发到班级群里；有问题也直接在该群里备注。',
        conditions: [{ when: '链接打不开', answer: '先确认链接可以访问' }],
      },
    ])
  })

  it('非数组报格式错，坏条目跳过', () => {
    expect(() => parseFaqs({ error: 'boom' })).toThrow(FaqError)
    expect(
      parseFaqs([
        { slug: 'ok', question: '问', answer: '答' },
        { slug: 'missing-answer', question: '问', answer: '' },
        null,
      ]),
    ).toEqual([{ slug: 'ok', question: '问', answer: '答', conditions: [] }])
  })

  it('503 提示服务唤醒，网络不通给可读提示', async () => {
    stubFetch({ ok: false, status: 503 })
    await expect(listFaqs()).rejects.toThrow(/正在唤醒/)

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )
    await expect(listFaqs()).rejects.toThrow(/网络/)
  })
})
