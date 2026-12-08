// 登录态唯一来源：token 与账号信息全站复用（身份条、我的页、个人信息页共用）。
// 匿名不被拦：登录态只决定各页展示什么，不做全站拦截。
import { createContext, useContext } from 'react'
import type { UserInfo } from '../services/auth'

export interface AuthState {
  token: string | null
  info: UserInfo | null
  /** 账号信息加载失败（非 401，如网关 5xx）：保留登录态，提示后可重试 */
  infoError: string | null
  /** 登录成功（token 已由 authService.login 写入本地），进入登录态并拉账号信息 */
  login: (token: string) => void
  /** 退出登录：清本地 token 与账号信息 */
  logout: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth 必须在 AuthProvider 内使用')
  }
  return ctx
}
