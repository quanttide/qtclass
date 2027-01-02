// 登录态上下文与 useAuth：与 AuthProvider 分文件，避免 fast refresh 规则告警。
import { createContext, useContext } from 'react'
import type { LoginOptions, UserInfo } from './client'

export interface AuthState {
  /** 当前 token（本地存储，未登录为 null） */
  token: string | null
  /** 账号信息（已登录且拉取成功时非空） */
  info: UserInfo | null
  /** 账号信息加载失败（非 401，如网关 5xx）：保留登录态，提示后可 reload */
  infoError: string | null
  /** 登录：成功进入登录态并拉账号信息；失败抛 AuthError，由调用方决定怎么显示 */
  login: (username: string, password: string, options?: LoginOptions) => Promise<void>
  /** 退出登录：清本地 token 与账号信息 */
  logout: () => void
  /** 重新拉账号信息（infoError 后重试用） */
  reload: () => Promise<void>
  /** 发手机验证码 */
  sendSmsCode: (phone: string) => Promise<void>
  /** 手机验证码注册：成功即进登录态并拉账号信息；失败抛 AuthError */
  registerBySms: (phone: string, code: string, password: string) => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

/** 取登录态：必须在 AuthProvider 内使用 */
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth 必须在 AuthProvider 内使用')
  }
  return ctx
}
