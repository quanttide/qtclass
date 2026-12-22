import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { ROUTE_PATHS } from '../routes'
import { useState } from 'react'

function Layout({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState('')

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      setTip('链接已复制')
    } catch {
      setTip('复制失败，请手动复制地址')
    }
    setTimeout(() => setTip(''), 2000)
  }

  return (
    <div className="app">
      <nav className="site-nav">
        <div className="nav-inner">
          <a className="site-brand" href={ROUTE_PATHS.home}>
            量潮课堂
          </a>
          <div className="site-links">
            <NavLink
              to={ROUTE_PATHS.home}
              end
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              首页
            </NavLink>
            <NavLink
              to={ROUTE_PATHS.classroom}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              课堂
            </NavLink>
            <NavLink
              to={ROUTE_PATHS.practice}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              实践
            </NavLink>
            <button onClick={handleCopyLink} style={{ marginLeft: '1rem' }}>
              分享
            </button>
            {tip && <span style={{ marginLeft: '0.5rem', fontSize: '0.9rem' }}>{tip}</span>}
          </div>
        </div>
      </nav>

      <header className="hero">
        <h1>量潮课堂</h1>
        <p>从课堂任务到真实工作</p>
      </header>

      <div className="content">{children}</div>
    </div>
  )
}

export default Layout
