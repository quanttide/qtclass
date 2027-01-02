import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import '@testing-library/jest-dom/vitest'
import Mine from './Mine'
import Profile from './Profile'
import AppBar from '../components/AppBar'
import { EnrollmentProvider } from '../components/EnrollmentProvider'
import { AuthProvider } from '../auth/context'
import { installContent } from '../test/content'

// 登录态走 localStorage（quanttide-auth-jwt）+ 本地 auth 的 AuthProvider；账号/注册走 fetch（oauth、userinfo）
beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

function wrap(ui: React.ReactNode) {
  return render(
    <MemoryRouter>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  )
}

function stubFetch(tokenResponse: unknown, userResponse: unknown) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('/oauth/token')) {
      return new Response(JSON.stringify(tokenResponse), { status: 200 })
    }
    if (url.includes('/userinfo')) {
      return new Response(JSON.stringify(userResponse), { status: 200 })
    }
    throw new Error(`unexpected fetch: ${url}`)
  })
}

describe('注册入口（手机号验证码）', () => {
  it('发码后按钮倒计时禁用；注册成功进登录态', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void init
      const url = String(input)
      if (url.includes('/oauth/sms/send')) {
        return new Response(JSON.stringify({ message: 'code sent' }), { status: 200 })
      }
      if (url.includes('/oauth/sms/register')) {
        return new Response(JSON.stringify({ access_token: 'jwt-new' }), { status: 200 })
      }
      if (url.includes('/userinfo')) {
        return new Response(
          JSON.stringify({
            sub: 'sub-2',
            username: '13900001234',
            email: '',
            phone: '13900001234',
            nickname: '139****1234',
          }),
          { status: 200 },
        )
      }
      throw new Error(`unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)
    wrap(<Mine />)
    fireEvent.click(screen.getByText('登录'))
    fireEvent.click(screen.getByRole('tab', { name: '注册' }))
    expect(screen.getByRole('form', { name: '注册量潮账号' })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('手机号'), { target: { value: '13900001234' } })
    fireEvent.click(screen.getByRole('button', { name: '获取验证码' }))
    await waitFor(() => expect(screen.getByRole('button', { name: /秒后重新获取/ })).toBeDisabled())

    fireEvent.change(screen.getByLabelText('验证码'), { target: { value: '123456' } })
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByRole('button', { name: '注册并登录' }))

    await waitFor(() => expect(screen.getByText('139****1234')).toBeInTheDocument())
    expect(localStorage.getItem('quanttide-auth-jwt')).toBe('jwt-new')
    const registerCall = fetchMock.mock.calls.find(([u]) => String(u).includes('/oauth/sms/register'))
    expect(registerCall).toBeTruthy()
    expect(String(registerCall?.[1]?.body)).toContain('"phone":"13900001234"')
  })

  it('手机号已注册（409）：切回登录 tab 并提示，保留手机号', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/oauth/sms/send')) {
          return new Response(JSON.stringify({ message: 'code sent' }), { status: 200 })
        }
        return new Response(JSON.stringify({ error: 'phone_taken', error_description: '手机号已注册' }), {
          status: 409,
        })
      }),
    )
    wrap(<Mine />)
    fireEvent.click(screen.getByText('登录'))
    fireEvent.click(screen.getByRole('tab', { name: '注册' }))
    fireEvent.change(screen.getByLabelText('手机号'), { target: { value: '13900001234' } })
    fireEvent.click(screen.getByRole('button', { name: '获取验证码' }))
    await waitFor(() => expect(screen.getByRole('button', { name: /秒后重新获取/ })).toBeDisabled())
    fireEvent.change(screen.getByLabelText('验证码'), { target: { value: '123456' } })
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByRole('button', { name: '注册并登录' }))

    await waitFor(() => expect(screen.getByText('这个手机号已注册过，请直接登录')).toBeInTheDocument())
    expect(screen.getByRole('form', { name: '登录量潮账号' })).toBeInTheDocument()
    expect(screen.getByLabelText('账号（手机号/邮箱/用户名）')).toHaveValue('13900001234')
  })

  it('验证码错误或过期（400）：给中文提示，不退出弹窗', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/oauth/sms/send')) {
          return new Response(JSON.stringify({ message: 'code sent' }), { status: 200 })
        }
        return new Response(
          JSON.stringify({ error: 'invalid_grant', error_description: 'invalid or expired verification code' }),
          { status: 400 },
        )
      }),
    )
    wrap(<Mine />)
    fireEvent.click(screen.getByText('登录'))
    fireEvent.click(screen.getByRole('tab', { name: '注册' }))
    fireEvent.change(screen.getByLabelText('手机号'), { target: { value: '13900001234' } })
    fireEvent.click(screen.getByRole('button', { name: '获取验证码' }))
    await waitFor(() => expect(screen.getByRole('button', { name: /秒后重新获取/ })).toBeDisabled())
    fireEvent.change(screen.getByLabelText('验证码'), { target: { value: '000000' } })
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByRole('button', { name: '注册并登录' }))

    await waitFor(() => expect(screen.getByText('验证码错误或已过期，请重新获取')).toBeInTheDocument())
    expect(screen.getByRole('form', { name: '注册量潮账号' })).toBeInTheDocument()
  })
})

describe('我的页（未登录）', () => {
  it('展示登录卡，不请求账号信息', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    wrap(<Mine />)
    expect(screen.getByText('登录')).toBeInTheDocument()
    expect(screen.getByText('登录后展示账号信息')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('点登录卡弹出登录窗；点遮罩关闭', () => {
    vi.stubGlobal('fetch', vi.fn())
    wrap(<Mine />)
    fireEvent.click(screen.getByText('登录'))
    expect(screen.getByRole('form', { name: '登录量潮账号' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '关闭' }))
    expect(screen.queryByRole('form', { name: '登录量潮账号' })).not.toBeInTheDocument()
  })

  it('登录成功后展示账号卡（昵称+用户名），并写入 token', async () => {
    vi.stubGlobal(
      'fetch',
      stubFetch({ access_token: 'jwt-1' }, {
        sub: 'sub-1',
        username: 'zhangsan',
        email: 'z@example.com',
        phone: '13800000000',
        nickname: '张三',
      }),
    )
    wrap(<Mine />)
    fireEvent.click(screen.getByText('登录'))
    fireEvent.change(screen.getByLabelText('账号（手机号/邮箱/用户名）'), {
      target: { value: 'zhangsan' },
    })
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: '登录' }))
    await waitFor(() => expect(screen.getByText('张三')).toBeInTheDocument())
    expect(screen.getByText('用户名：zhangsan')).toBeInTheDocument()
    expect(localStorage.getItem('quanttide-auth-jwt')).toBe('jwt-1')
    expect(screen.queryByRole('form', { name: '登录量潮账号' })).not.toBeInTheDocument()
  })

  it('登录失败展示服务端错误', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ error_description: '账号或密码错误' }), { status: 400 }),
      ),
    )
    wrap(<Mine />)
    fireEvent.click(screen.getByText('登录'))
    fireEvent.change(screen.getByLabelText('账号（手机号/邮箱/用户名）'), {
      target: { value: 'zhangsan' },
    })
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'bad' } })
    fireEvent.click(screen.getByRole('button', { name: '登录' }))
    await waitFor(() => expect(screen.getByText('账号或密码错误')).toBeInTheDocument())
    expect(screen.getByText('登录后展示账号信息')).toBeInTheDocument()
  })

  it('已有 token 但已失效（401）：退回未登录态', async () => {
    localStorage.setItem('quanttide-auth-jwt', 'expired')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('unauthorized', { status: 401 })),
    )
    wrap(<Mine />)
    await waitFor(() => expect(screen.getByText('登录后展示账号信息')).toBeInTheDocument())
    expect(localStorage.getItem('quanttide-auth-jwt')).toBeNull()
  })

  it('意见反馈入口指向 /mine/feedback', () => {
    vi.stubGlobal('fetch', vi.fn())
    wrap(<Mine />)
    expect(screen.getByRole('link', { name: '意见反馈' })).toHaveAttribute('href', '/mine/feedback')
  })

  it('常见问题入口指向 /mine/faqs（未登录也可见）', () => {
    vi.stubGlobal('fetch', vi.fn())
    wrap(<Mine />)
    expect(screen.getByRole('link', { name: '常见问题' })).toHaveAttribute('href', '/mine/faqs')
  })
})

describe('我的页（我报的班）', () => {
  function wrapEnrolled(ui: React.ReactNode) {
    return render(
      <MemoryRouter>
        <AuthProvider>
          <EnrollmentProvider>{ui}</EnrollmentProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
  }

  function stubRoster(enrollments: unknown[]) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/userinfo')) {
          return new Response(
            JSON.stringify({ sub: 's', username: 'zhangsan', email: '', phone: '', nickname: '张三' }),
            { status: 200 },
          )
        }
        if (url.includes('/enrollments')) {
          return new Response(JSON.stringify({ enrollments }), { status: 200 })
        }
        throw new Error(`unexpected fetch: ${url}`)
      }),
    )
  }

  it('已登录且报过名：列出班级名与状态', async () => {
    installContent()
    localStorage.setItem('quanttide-auth-jwt', 'jwt-1')
    stubRoster([{ subject: 'zhangsan', username: 'zhangsan', classId: 'demo-programming-1', createdAt: '2026-12-08T00:00:00Z' }])
    wrapEnrolled(<Mine />)

    await waitFor(() => expect(screen.getByText('我报的班')).toBeInTheDocument())
    expect(screen.getByText('示例编程 · 首期')).toBeInTheDocument()
    expect(screen.getByText('招生中')).toBeInTheDocument()
  })

  it('已登录没报过班：不出这个区块', async () => {
    installContent()
    localStorage.setItem('quanttide-auth-jwt', 'jwt-1')
    stubRoster([])
    wrapEnrolled(<Mine />)

    await waitFor(() => expect(screen.getByText('张三')).toBeInTheDocument())
    expect(screen.queryByText('我报的班')).toBeNull()
  })
})

describe('个人信息页', () => {
  it('展示昵称/用户名/手机号/邮箱；手机号邮箱未绑定给占位', async () => {
    localStorage.setItem('quanttide-auth-jwt', 'jwt-1')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ sub: 's', username: 'zhangsan', email: '', phone: '', nickname: '张三' }),
          { status: 200 },
        ),
      ),
    )
    wrap(<Profile />)
    await waitFor(() => expect(screen.getByText('张三')).toBeInTheDocument())
    expect(screen.getByText('用户名')).toBeInTheDocument()
    expect(screen.getByText('zhangsan')).toBeInTheDocument()
    expect(screen.getAllByText('未绑定').length).toBe(2)
  })

  it('加载失败给错误提示；点退出登录清 token', async () => {
    localStorage.setItem('quanttide-auth-jwt', 'jwt-1')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('boom', { status: 500 })),
    )
    wrap(<Profile />)
    await waitFor(() =>
      expect(screen.getByText('加载账号信息失败，请稍后重试')).toBeInTheDocument(),
    )
    fireEvent.click(screen.getByRole('button', { name: '退出登录' }))
    expect(localStorage.getItem('quanttide-auth-jwt')).toBeNull()
  })
})

describe('身份条（顶栏右侧）', () => {
  it('未登录给「登录」，点它去「我的」页', () => {
    vi.stubGlobal('fetch', vi.fn())
    wrap(<AppBar />)
    const me = screen.getByRole('link', { name: '登录' })
    expect(me).toHaveAttribute('href', '/mine')
  })

  it('已登录给头像字（昵称首字），同样去「我的」页', async () => {
    localStorage.setItem('quanttide-auth-jwt', 'jwt-1')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ sub: 's', username: 'zhangsan', email: '', phone: '', nickname: '张三' }),
          { status: 200 },
        ),
      ),
    )
    wrap(<AppBar />)
    await waitFor(() => expect(screen.getByRole('link', { name: '我的' })).toBeInTheDocument())
    expect(screen.getByText('张')).toBeInTheDocument()
  })
})
