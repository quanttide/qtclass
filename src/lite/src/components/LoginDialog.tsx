// 登录窗：量潮账号密码登录与手机号验证码注册（与身份云 Lite 同一账号系统）。
// 我的页与课程页共用——报名需要登录，不该为了弹窗把人赶回「我的」。
import { useEffect, useState, type FormEvent } from 'react'
import { AuthError, WAKING_HINT } from '../auth/client'
import { useAuth } from '../auth/state'

type AuthMode = 'login' | 'register'

const SMS_COUNTDOWN_SECONDS = 60

function LoginDialog(props: { onClose: () => void }) {
  const { login, sendSmsCode, registerBySms } = useAuth()
  const [mode, setMode] = useState<AuthMode>('login')
  const [username, setUsername] = useState('')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [hint, setHint] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isLogin = mode === 'login'

  useEffect(() => {
    if (countdown <= 0) return
    const timer = setTimeout(() => setCountdown((n) => (n > 0 ? n - 1 : 0)), 1000)
    return () => clearTimeout(timer)
  }, [countdown])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setHint(null)
    setError(null)
    if (!isLogin && password.length < 6) {
      setError('密码至少 6 位')
      return
    }
    setLoading(true)
    try {
      const account = username.trim()
      if (isLogin) {
        // 唤醒重试与提示口径在客户端：onRetry 给成品文案
        await login(account, password, { onRetry: ({ hint: retryText }) => setHint(retryText) })
      } else {
        await registerBySms(phone.trim(), code.trim(), password)
      }
      props.onClose()
    } catch (err) {
      setHint(null)
      const status = err instanceof AuthError ? err.status : undefined
      if (err instanceof AuthError && err.waking) {
        setError(WAKING_HINT)
      } else if (!isLogin && status === 409) {
        // 手机号已注册：切回登录 tab，保留已填手机号
        setMode('login')
        setUsername(phone.trim())
        setError('这个手机号已注册过，请直接登录')
      } else if (!isLogin && status === 400) {
        setError('验证码错误或已过期，请重新获取')
      } else if (err instanceof AuthError) {
        setError(err.message)
      } else {
        setError(isLogin ? '登录失败，请检查网络' : '注册失败，请检查网络')
      }
      setLoading(false)
    }
  }

  const handleSendCode = async () => {
    setHint(null)
    setError(null)
    const target = phone.trim()
    if (!target) {
      setError('请先填写手机号')
      return
    }
    setSending(true)
    try {
      await sendSmsCode(target)
      setCountdown(SMS_COUNTDOWN_SECONDS)
    } catch (err) {
      const status = err instanceof AuthError ? err.status : undefined
      if (status === 429) {
        setError('发送太频繁，稍后再试')
      } else if (err instanceof AuthError && err.waking) {
        setError(WAKING_HINT)
      } else if (err instanceof AuthError) {
        setError(err.message)
      } else {
        setError('验证码发送失败，请检查网络')
      }
    } finally {
      setSending(false)
    }
  }

  function switchMode(next: AuthMode) {
    setMode(next)
    setError(null)
    setHint(null)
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
        {isLogin ? (
          <input
            className="field"
            aria-label="账号（手机号/邮箱/用户名）"
            placeholder="账号（手机号/邮箱/用户名）"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        ) : (
          <>
            <div className="smsRow">
              <input
                className="field"
                aria-label="手机号"
                placeholder="手机号"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <button
                type="button"
                className="secondaryButton"
                disabled={sending || countdown > 0}
                onClick={handleSendCode}
              >
                {countdown > 0 ? `${countdown} 秒后重新获取` : sending ? '发送中…' : '获取验证码'}
              </button>
            </div>
            <input
              className="field"
              aria-label="验证码"
              placeholder="6 位验证码"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </>
        )}
        <input
          className="field"
          aria-label="密码"
          placeholder={isLogin ? '密码' : '密码（至少 6 位）'}
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {hint && <p className="liteNote">{hint}</p>}
        {error && <p className="liteError">{error}</p>}
        <button className="primaryButton" type="submit" disabled={loading}>
          {loading ? (isLogin ? '登录中…' : '注册中…') : isLogin ? '登录' : '注册并登录'}
        </button>
      </form>
    </div>
  )
}

export default LoginDialog
