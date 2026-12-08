// 个人信息页（压入页）：微信「个人信息」式分组行——头像、昵称、用户名、手机号、邮箱；底部退出登录。
// 账号信息来自 AuthProvider（装载时已拉取）；改昵称、改密码在身份云 Lite，这里只读展示。
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../routes'
import { useAuth } from 'react-quanttide-auth'

function Profile() {
  const navigate = useNavigate()
  const { token, info, infoError, logout } = useAuth()

  // 匿名直达（token 失效后深链进入）：退回「我的」
  useEffect(() => {
    if (!token) {
      navigate(ROUTE_PATHS.mine, { replace: true })
    }
  }, [token, navigate])

  // token 失效由 AuthProvider 统一处理（清 token 后上面的 effect 接管跳转）
  if (!token) {
    return null
  }

  if (infoError) {
    return (
      <main>
        <p className="mineHint">{infoError}</p>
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
