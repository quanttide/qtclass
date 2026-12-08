// 我的：微信式个人页——未登录展示登录卡，点击弹登录窗；已登录展示账号卡，点击进个人信息页。
// 登录态来自 AuthProvider（与顶栏身份条共用），本页只管展示与弹窗。
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../routes'
import { authService, AuthError } from '../services/auth'
import { useAuth } from '../auth/authContext'

// 登录窗重试：网关 5xx 多为共享 RDS 冷启动，自动重试，不把「服务正在唤醒」当成登录失败
const ATTEMPTS = 3
const RETRY_DELAY_MS = 3000

function Mine() {
  const { token, info, login } = useAuth()
  const [loginOpen, setLoginOpen] = useState(false)

  const loggedIn = token !== null
  const displayName = info?.nickname || info?.username || ''

  return (
    <main>
      {loggedIn ? (
        <Link to={ROUTE_PATHS.profile} className="mineUserCard">
          <span className="mineAvatar">{displayName ? displayName[0] : '…'}</span>
          <span className="mineUserText">
            <strong>{displayName || '…'}</strong>
            <small>用户名：{info?.username || '—'}</small>
          </span>
          <span className="mineChevron" aria-hidden="true">
            ›
          </span>
        </Link>
      ) : (
        <button type="button" className="mineLoginCard" onClick={() => setLoginOpen(true)}>
          <span className="mineAvatar">人</span>
          <span className="mineUserText">
            <strong>登录</strong>
            <small>登录后展示账号信息</small>
          </span>
          <span className="mineChevron" aria-hidden="true">
            ›
          </span>
        </button>
      )}

      <div className="mineCard">
        <Link to={ROUTE_PATHS.feedback} className="liteLink">
          反馈
        </Link>
      </div>

      {loginOpen && (
        <LoginDialog
          onClose={() => setLoginOpen(false)}
          onLoggedIn={(t) => {
            setLoginOpen(false)
            login(t)
          }}
        />
      )}
    </main>
  )
}

// 登录窗：量潮账号密码登录与注册（与身份云 Lite 同一账号系统）
type AuthMode = 'login' | 'register'

function LoginDialog(props: { onClose: () => void; onLoggedIn: (token: string) => void }) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isLogin = mode === 'login'

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    await run(ATTEMPTS)
  }

  function switchMode(next: AuthMode) {
    setMode(next)
    setError(null)
  }

  async function run(retriesLeft: number) {
    setLoading(true)
    setError(null)
    try {
      const account = username.trim()
      const t = isLogin
        ? await authService.login(account, password)
        : await authService.register(account, password)
      props.onLoggedIn(t)
    } catch (err) {
      if (err instanceof AuthError && err.waking && retriesLeft > 1) {
        setError('认证服务正在唤醒（首次访问约 1 分钟），正在重试…')
        setTimeout(() => void run(retriesLeft - 1), RETRY_DELAY_MS)
        return
      }
      setError(err instanceof AuthError ? err.message : isLogin ? '登录失败，请检查网络' : '注册失败，请检查网络')
      setLoading(false)
    }
  }

  return (
    <div className="loginOverlay" onClick={props.onClose}>
      <form
        className="loginModal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        aria-label={isLogin ? '登录量潮账号' : '注册量潮账号'}
      >
        <button type="button" className="loginClose" aria-label="关闭" onClick={props.onClose}>
          ×
        </button>
        <h2 className="loginTitle">{isLogin ? '登录量潮账号' : '注册量潮账号'}</h2>
        <div className="authTabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={isLogin}
            className={`authTab${isLogin ? ' active' : ''}`}
            onClick={() => switchMode('login')}
          >
            登录
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isLogin}
            className={`authTab${isLogin ? '' : ' active'}`}
            onClick={() => switchMode('register')}
          >
            注册
          </button>
        </div>
        <input
          className="field"
          aria-label="账号（手机号/邮箱/用户名）"
          placeholder="账号（手机号/邮箱/用户名）"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          className="field"
          aria-label="密码"
          placeholder={isLogin ? '密码' : '密码（至少 6 位）'}
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="liteError">{error}</p>}
        <button className="primaryButton" type="submit" disabled={loading}>
          {loading ? (isLogin ? '登录中…' : '注册中…') : isLogin ? '登录' : '注册并登录'}
        </button>
      </form>
    </div>
  )
}

export default Mine
