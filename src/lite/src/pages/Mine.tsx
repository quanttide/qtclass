// 我的：微信式个人页——未登录展示登录卡，点击弹登录窗；已登录展示账号卡，点击进个人信息页。
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../routes'
import { authService, fetchUserInfo, AuthError, type UserInfo } from '../services/auth'

// 登录窗重试：网关 5xx 多为共享 RDS 冷启动，自动重试，不把「服务正在唤醒」当成登录失败
const ATTEMPTS = 3
const RETRY_DELAY_MS = 3000

function Mine() {
  const [token, setToken] = useState<string | null>(() => authService.storedToken())
  const [info, setInfo] = useState<UserInfo | null>(null)
  const [loginOpen, setLoginOpen] = useState(false)

  // 状态只在 promise 回调里更新：effect 体内同步 setState 会触发级联渲染；
  // 401（token 失效）退回未登录态，其余失败保留登录态但不展示信息
  const load = useCallback(
    (t: string): Promise<void> =>
      fetchUserInfo(t).then(
        (next) => setInfo(next),
        (err) => {
          if (err instanceof AuthError && err.status === 401) {
            authService.logout()
            setToken(null)
            setInfo(null)
          }
        },
      ),
    [],
  )

  useEffect(() => {
    if (token) {
      void load(token)
    }
  }, [token, load])

  const loggedIn = token !== null
  const displayName = info?.nickname || info?.username || ''

  return (
    <main>
      {loggedIn ? (
        <Link to={ROUTE_PATHS.profile} className="mineUserCard">
          <span className="mineAvatar">{displayName ? displayName[0] : '人'}</span>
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
            setToken(t)
          }}
        />
      )}
    </main>
  )
}

// 登录窗：量潮账号密码登录（与身份云 Lite 同一账号系统）
function LoginDialog(props: { onClose: () => void; onLoggedIn: (token: string) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    await login(ATTEMPTS)
  }

  async function login(retriesLeft: number) {
    setLoading(true)
    setError(null)
    try {
      const t = await authService.login(username.trim(), password)
      props.onLoggedIn(t)
    } catch (err) {
      if (err instanceof AuthError && err.waking && retriesLeft > 1) {
        setError('认证服务正在唤醒（首次访问约 1 分钟），正在重试…')
        setTimeout(() => void login(retriesLeft - 1), RETRY_DELAY_MS)
        return
      }
      setError(err instanceof AuthError ? err.message : '登录失败，请检查网络')
      setLoading(false)
    }
  }

  return (
    <div className="loginOverlay" onClick={props.onClose}>
      <form
        className="loginModal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        aria-label="登录量潮账号"
      >
        <button type="button" className="loginClose" aria-label="关闭" onClick={props.onClose}>
          ×
        </button>
        <h2 className="loginTitle">登录量潮账号</h2>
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
          placeholder="密码"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="liteError">{error}</p>}
        <button className="primaryButton" type="submit" disabled={loading}>
          {loading ? '登录中…' : '登录'}
        </button>
      </form>
    </div>
  )
}

export default Mine
