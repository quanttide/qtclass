// 我的：微信式个人页——未登录展示登录卡，点击弹登录窗；已登录展示账号卡，点击进个人信息页。
import { useAuth } from '../auth/state'
// 登录态来自 AuthProvider（与顶栏身份条共用），本页只管展示与弹窗。
import { useState } from 'react'
import { Link } from 'react-router-dom'
import ContentGate from '../components/ContentGate'
import LoginDialog from '../components/LoginDialog'
import { useEnrollments } from '../components/enrollmentContext'
import { classById, CLASS_STATUS_LABEL } from '../models/class'
import { getCourse } from '../models/course'
import { ROUTE_PATHS } from '../routes'

// 我报的班：只在这一块等 /classes 与 /courses；账号卡、钱包、反馈等不依赖内容
function EnrolledClassCard({ ids }: { ids: string[] }) {
  return (
    <div className="mineCard">
      <p className="mineHint">我报的班</p>
      <ul className="mineEnrollList">
        {ids.map((id) => {
          const cls = classById(id)
          return (
            <li key={id} className="mineEnrollItem">
              <span className="mineEnrollName">
                {cls ? `${getCourse(cls.course)?.name ?? cls.course} · ${cls.name}` : id}
              </span>
              {cls && (
                <span className={`classBadge ${cls.status}`}>
                  {CLASS_STATUS_LABEL[cls.status]}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Mine() {
  const { token, info } = useAuth()
  const { ids: enrolled } = useEnrollments()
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

      {loggedIn && enrolled.length > 0 && (
        <ContentGate resources={['classes', 'courses']} loadingText="正在加载我报的班…">
          <EnrolledClassCard ids={enrolled} />
        </ContentGate>
      )}

      {loggedIn && (
        <div className="mineCard">
          <Link to={ROUTE_PATHS.wallet} className="liteLink">
            我的钱包（余额、代金券与消费记录）
          </Link>
        </div>
      )}

      <div className="mineCard">
        <Link to={ROUTE_PATHS.mineFaqs} className="liteLink">
          常见问题
        </Link>
      </div>

      <div className="mineCard">
        <Link to={ROUTE_PATHS.mineFeedback} className="liteLink">
          意见反馈
        </Link>
      </div>

      {loginOpen && (
        <LoginDialog onClose={() => setLoginOpen(false)} />
      )}
    </main>
  )
}

export default Mine
