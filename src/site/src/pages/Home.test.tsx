import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'

describe('首页招生状态', () => {
  it('只列招生中的班级，并给出去课堂的入口', () => {
    window.history.pushState({}, '', '/')
    const { container } = render(<App />)
    const status = container.querySelector('.homeClassStatus')
    expect(status).toHaveTextContent('当前开放：AI 创意班、AI 办公班。')
    expect(status).not.toHaveTextContent('AI 编程班')
    expect(screen.getByRole('link', { name: '查看招生信息' })).toHaveAttribute('href', '/classroom')
  })
})

afterEach(cleanup)
