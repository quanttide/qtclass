// 量潮身份云的 React 绑定：把登录态收成全站唯一来源。
// 本地实现取代工具包绑定：装载时读 token 并拉账号信息；401（token 失效）自动退回未登录态；
// 登录、短信注册、退出后同步。
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthClient, AuthError, type LoginOptions, type UserInfo } from './client'
import { AuthContext, type AuthState } from './state'

export interface AuthProviderProps {
  children: ReactNode
  client?: AuthClient
}


export function AuthProvider({ children, client }: AuthProviderProps) {
  // 缺省客户端按需创建：模块加载时创建会触碰 localStorage，不利于非浏览器环境
  const auth = useMemo(() => client ?? new AuthClient(), [client])
  const [token, setToken] = useState(() => auth.token())
  const [info, setInfo] = useState<UserInfo | null>(null)
  const [infoError, setInfoError] = useState<string | null>(null)

  // 状态只在 promise 回调里更新：effect 体内同步 setState 会触发级联渲染
  const load = useCallback(
    () =>
      auth.fetchUserInfo().then(
        (next) => {
          setInfo(next)
          setInfoError(null)
        },
        (err) => {
          // token 失效：清本地留痕并退回未登录态，页面按未登录展示
          if (err instanceof AuthError && err.status === 401) {
            auth.logout()
            setToken(null)
            setInfo(null)
            return
          }
          setInfoError('加载账号信息失败，请稍后重试')
        },
      ),
    [auth],
  )

  useEffect(() => {
    if (token) {
      void load()
    }
  }, [token, load])

  const login = useCallback(
    async (username: string, password: string, options?: LoginOptions) => {
      await auth.login(username, password, options)
      setToken(auth.token())
    },
    [auth],
  )

  const registerBySms = useCallback(
    async (phone: string, code: string, password: string) => {
      await auth.registerBySms(phone, code, password)
      setToken(auth.token())
    },
    [auth],
  )

  const sendSmsCode = useCallback(async (phone: string) => auth.sendSmsCode(phone), [auth])

  const logout = useCallback(() => {
    auth.logout()
    setToken(null)
    setInfo(null)
    setInfoError(null)
  }, [auth])

  const reload = useCallback(async () => {
    if (token) {
      await load()
    }
  }, [load, token])

  const value: AuthState = { token, info, infoError, login, logout, reload, sendSmsCode, registerBySms }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
