// 登录态提供者：装载时读本地 token 并拉账号信息；401（token 失效）自动退回未登录态。
// 状态只在 promise 回调里更新：effect 体内同步 setState 会触发级联渲染。
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { authService, fetchUserInfo, AuthError, type UserInfo } from '../services/auth'
import { AuthContext, type AuthState } from './authContext'

function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => authService.storedToken())
  const [info, setInfo] = useState<UserInfo | null>(null)
  const [infoError, setInfoError] = useState<string | null>(null)

  const load = useCallback(
    (t: string): Promise<void> =>
      fetchUserInfo(t).then(
        (next) => {
          setInfo(next)
          setInfoError(null)
        },
        (err: unknown) => {
          if (err instanceof AuthError && err.status === 401) {
            authService.logout()
            setToken(null)
            setInfo(null)
            return
          }
          setInfoError('加载账号信息失败，请稍后重试')
        },
      ),
    [],
  )

  useEffect(() => {
    if (token) {
      void load(token)
    }
  }, [token, load])

  const login = useCallback((t: string) => setToken(t), [])
  const logout = useCallback(() => {
    authService.logout()
    setToken(null)
    setInfo(null)
    setInfoError(null)
  }, [])

  const value: AuthState = { token, info, infoError, login, logout }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
