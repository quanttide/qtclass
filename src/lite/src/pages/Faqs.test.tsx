import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import '@testing-library/jest-dom/vitest'
import Faqs from './Faqs'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function wrap() {
  return render(
    <MemoryRouter>
      <Faqs />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('常见问题页', () => {
  it('展示问题、答案与适用条件，不露内部依据', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse([
          {
            slug: 'homework-submit-link',
            question: '作业怎么提交？有问题怎么备注？',
            answer: '把作业链接直接发到班级群里；有问题也直接在该群里备注。',
            conditions: [{ when: '链接由别人代发', answer: '确认本人能看到链接' }],
            basis: '内部依据不外露',
            confidence: '未确认',
          },
        ]),
      ),
    )
    wrap()

    expect(await screen.findByRole('heading', { name: '作业怎么提交？有问题怎么备注？' })).toBeInTheDocument()
    expect(screen.getByText('把作业链接直接发到班级群里；有问题也直接在该群里备注。')).toBeInTheDocument()
    expect(screen.getByText('链接由别人代发')).toBeInTheDocument()
    expect(screen.getByText('确认本人能看到链接')).toBeInTheDocument()
    expect(screen.queryByText('内部依据不外露')).toBeNull()
    expect(screen.getByRole('link', { name: '没找到答案？去意见反馈' })).toHaveAttribute(
      'href',
      '/mine/feedback',
    )
  })

  it('空列表给「暂无常见问题」', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse([])))
    wrap()
    expect(await screen.findByText('暂无常见问题')).toBeInTheDocument()
  })

  it('加载失败给可读提示，点重试重新拉取', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(
        jsonResponse([{ slug: 'a', question: '问', answer: '答', conditions: [] }]),
      )
    vi.stubGlobal('fetch', fetchMock)
    wrap()

    expect(await screen.findByText(/连不上常见问题服务/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: '问' })).toBeInTheDocument())
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
