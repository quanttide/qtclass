// 个人信息页（压入页）：微信「个人信息」式分组行——头像、昵称、用户名、手机号、邮箱；底部退出登录。
// 改昵称、改密码在身份云 Lite（lite.auth.cloud.quanttide.com），这里只读展示。
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../routes'
import { authService, fetchUserInfo, AuthError, type UserInfo } from '../services/auth'

function Profile() {
  const navigate = useNavigate()
  const [info, setInfo] = useState<UserInfo | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const token = authService.storedToken()
    if (!token) {
      navigate(ROUTE_PATHS.mine, { replace: true })
      return
    }
    fetchUserInfo(token).then(
      (next) => setInfo(next),
      (err) => {
        if (err instanceof AuthError && err.status === 401) {
          authService.logout()
          navigate(ROUTE_PATHS.mine, { replace: true })
          return
        }
        setError('加载账号信息失败，请稍后重试')
      },
    )
  }, [navigate])

  const logout = () => {
    authService.logout()
    navigate(ROUTE_PATHS.mine, { replace: true })
  }

  if (error) {
    return (
      <main>
        <p className="mineHint">{error}</p>
        <button type="button" className="logoutButton" onClick={logout}>
          退出登录
        </button>
      </main>
    )
  }

  return (
    <main>
      <dl className="profileList">
        <div className="profileRow">
          <dt>头像</dt>
          <dd>
            <span className="mineAvatar mineAvatarSmall">
              {info ? (info.nickname || info.username || '人')[0] : '…'}
            </span>
          </dd>
        </div>
        <div className="profileRow">
          <dt>昵称</dt>
          <dd>{info?.nickname || '未设置'}</dd>
        </div>
        <div className="profileRow">
          <dt>用户名</dt>
          <dd>{info?.username || '—'}</dd>
        </div>
        <div className="profileRow">
          <dt>手机号</dt>
          <dd>{info?.phone || '未绑定'}</dd>
        </div>
        <div className="profileRow">
          <dt>邮箱</dt>
          <dd>{info?.email || '未绑定'}</dd>
        </div>
      </dl>
      <p className="profileHint">昵称与密码在「身份云 Lite」中修改</p>
      <button type="button" className="logoutButton" onClick={logout}>
        退出登录
      </button>
    </main>
  )
}

export default Profile
