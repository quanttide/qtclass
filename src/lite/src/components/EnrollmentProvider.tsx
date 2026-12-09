// 报名状态的单一落点：登录后问一次服务端「我报了哪些班」，报名成功即时并入。
// 课堂首页班级卡、课程详情、「我的」页共用同一份名单——报名写进去，页面就得接得住
// （12-08 实测反馈「点完报名其他页面没看到变化」的正面修复）。
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from 'react-quanttide-auth'
import { EnrollmentContext, type EnrollmentContextValue } from './enrollmentContext'
import { EnrollmentError, enrollCohort, listEnrollments } from '../services/enrollments'

export function EnrollmentProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  // 名单与它属于哪个登录态一起存：换号 / 退出时旧名单自动作废，不用在 effect 里清状态
  const [roster, setRoster] = useState<{ token: string | null; ids: string[] }>({
    token: null,
    ids: [],
  })

  // 名单随登录态刷新：登录、退出、换号都重新问一次服务端，不在本地记「已报名」
  useEffect(() => {
    if (!token) return
    let alive = true
    void listEnrollments(token).then(
      (rows) => {
        if (alive) setRoster({ token, ids: rows.map((row) => row.cohortId) })
      },
      () => {
        // 名单拉不到不挡页面：各页按未报名渲染，按下报名按钮时服务端还会再校验一次
        if (alive) setRoster({ token, ids: [] })
      },
    )
    return () => {
      alive = false
    }
  }, [token])

  const enroll = useCallback(
    async (cohortId: string) => {
      if (!token) throw new EnrollmentError('请先登录再报名')
      await enrollCohort(token, cohortId)
      setRoster((prev) => {
        const ids = prev.token === token ? prev.ids : []
        return { token, ids: ids.includes(cohortId) ? ids : [...ids, cohortId] }
      })
    },
    [token],
  )

  const value = useMemo<EnrollmentContextValue>(
    () => ({ ids: roster.token === token ? roster.ids : [], enroll }),
    [roster, token, enroll],
  )

  return <EnrollmentContext.Provider value={value}>{children}</EnrollmentContext.Provider>
}
