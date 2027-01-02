import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { StrictMode } from 'react'
import { Link, useParams } from 'react-router-dom'
import App from '../App'
import { classroomCoursePath, ROUTE_PATHS } from '../routes'

// 仅用合成页面验证 App 的实际路由装配，不依赖课程资料或线上请求。
vi.mock('../pages/Home', () => ({ default: () => <main>示例首页</main> }))
vi.mock('../pages/Practice', () => ({ default: () => <main>示例实践</main> }))
vi.mock('../pages/Classroom', () => ({
  default: () => (
    <main>
      <Link to={classroomCoursePath('sample-a')}>打开示例详情</Link>
      <Link to={`${classroomCoursePath('sample-a')}#details`}>打开详情锚点</Link>
      <Link to={`${ROUTE_PATHS.classroom}?filter=second`}>筛选示例</Link>
      <Link to={`${ROUTE_PATHS.classroom}#details`}>页内锚点</Link>
    </main>
  ),
}))
vi.mock('../pages/ClassroomDetail', () => ({
  default: function SampleDetail() {
    const { slug } = useParams()
    return (
      <main>
        <h2>示例详情正文 {slug}</h2>
        <Link to={classroomCoursePath('sample-b')}>另一个示例</Link>
      </main>
    )
  },
}))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('页面导航的滚动位置', () => {
  it('从课堂进入详情时即时回顶，避免跳过新页面的标题', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState({}, '', '/classroom')
    render(<App />)
    scrollTo.mockClear()

    fireEvent.click(screen.getByRole('link', { name: '打开示例详情' }))

    expect(screen.getByRole('heading', { name: '示例详情正文 sample-a' })).toBeInTheDocument()
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 0, top: 0, behavior: 'instant' })
  })

  it('同一个详情组件切换班级 slug 时也复位', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState({}, '', classroomCoursePath('sample-a'))
    render(<App />)
    scrollTo.mockClear()

    fireEvent.click(screen.getByRole('link', { name: '另一个示例' }))

    expect(screen.getByRole('heading', { name: '示例详情正文 sample-b' })).toBeInTheDocument()
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 0, top: 0, behavior: 'instant' })
  })

  it('旧地址 REPLACE 到新页面也复位', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState({}, '', '/prices')
    render(<App />)

    expect(screen.getByRole('link', { name: '打开示例详情' })).toBeInTheDocument()
    expect(window.location.pathname).toBe(ROUTE_PATHS.classroom)
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 0, top: 0, behavior: 'instant' })
  })

  it.each([
    '/classroom',
    '/classroom/sample-a',
    '/classroom?filter=second#details',
  ])('初次加载 %s 不干预浏览器位置恢复', (path) => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState({}, '', path)
    render(<StrictMode><App /></StrictMode>)

    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('POP 后退和前进均不主动回顶', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState({}, '', ROUTE_PATHS.classroom)
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: '打开示例详情' }))
    scrollTo.mockClear()

    window.history.back()
    await waitFor(() => expect(screen.getByRole('link', { name: '打开示例详情' })).toBeInTheDocument())
    expect(scrollTo).not.toHaveBeenCalled()

    window.history.forward()
    await waitFor(() => expect(screen.getByRole('heading', { name: '示例详情正文 sample-a' })).toBeInTheDocument())
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it.each(['筛选示例', '页内锚点'])('只改 query 或 hash：%s 不复位', (name) => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState({}, '', ROUTE_PATHS.classroom)
    render(<App />)
    scrollTo.mockClear()

    fireEvent.click(screen.getByRole('link', { name }))

    expect(window.location.pathname).toBe(ROUTE_PATHS.classroom)
    expect(window.location.search || window.location.hash).not.toBe('')
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('POP 回列表后仅改 query，不因导航类型变化而复位', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState({}, '', ROUTE_PATHS.classroom)
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: '打开示例详情' }))
    window.history.back()
    await waitFor(() => expect(screen.getByRole('link', { name: '筛选示例' })).toBeInTheDocument())
    scrollTo.mockClear()

    fireEvent.click(screen.getByRole('link', { name: '筛选示例' }))

    expect(window.location.search).toBe('?filter=second')
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('跨页面带 hash 时不抢锚点，之后进入普通页面仍能复位', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState({}, '', ROUTE_PATHS.classroom)
    render(<App />)
    scrollTo.mockClear()

    fireEvent.click(screen.getByRole('link', { name: '打开详情锚点' }))
    expect(screen.getByRole('heading', { name: '示例详情正文 sample-a' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#details')
    expect(scrollTo).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('link', { name: '另一个示例' }))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 0, top: 0, behavior: 'instant' })
  })
})
