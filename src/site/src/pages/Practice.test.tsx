import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import App from '../App'

// 实践页：介绍实训基地的模式
describe('实践页', () => {
  it('渲染实践模式介绍', () => {
    window.history.pushState({}, '', '/practice')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '实践模式' })).toBeInTheDocument()
    expect(screen.getAllByText(/实训基地/).length).toBeGreaterThan(0)
    expect(screen.getByText(/实践全程免费/)).toBeInTheDocument()
  })
})

afterEach(cleanup)
