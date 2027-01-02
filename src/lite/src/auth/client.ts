// 量潮身份云本地客户端：登录、短信注册、token 存储、账号信息。
// 取代 quanttide-auth 工具包，lite 自己持有一份身份对接实现。
const TOKEN_STORAGE_KEY = 'quanttide-auth-jwt'
/** 唤醒重试默认值：与参考实现一致（3 次 × 3 秒） */
const DEFAULT_RETRIES = 3
const DEFAULT_RETRY_DELAY_MS = 3000
/** 冷启动唤醒的终态提示：重试耗尽后直接展示给用户 */
export const WAKING_HINT = '认证服务正在唤醒（首次访问约 1 分钟），请稍后重试'
/** 登录凭证不通过的统一提示：服务端返回的是英文 OAuth 原文，不上界面 */
export const CREDENTIAL_HINT = '账号或密码错误'
/** 账号停用的统一提示：服务端给 account_disabled，同样不上英文原文 */
export const DISABLED_HINT = '账号已停用，请联系管理员'

const metaEnv = import.meta.env
const LOCAL_BASE_URL = 'http://localhost:8080'
const PROD_BASE_URL = 'https://api.quanttide.com/qtcloud-auth'

/** 默认身份云地址：构建注入 QTCLOUD_AUTH_BASE_URL 优先，未注入时开发模式回本地联调、正式构建回生产入口 */
export const DEFAULT_BASE_URL =
  metaEnv?.QTCLOUD_AUTH_BASE_URL?.trim() || (metaEnv?.DEV ? LOCAL_BASE_URL : PROD_BASE_URL)

/** 登录异常：携带状态码与服务端错误信息 */
export class AuthError extends Error {
  readonly status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
  /** 网关 502/503/504：共享 RDS Serverless 冷启动在唤醒，等一会儿重试即可恢复 */
  get waking(): boolean {
    return this.status === 502 || this.status === 503 || this.status === 504
  }
}

export interface UserInfo {
  sub: string
  username: string
  email: string
  email_verified: boolean
  phone: string
  nickname: string
  is_active: boolean
  updated_at: string
}

export interface RetryInfo {
  attempt: number
  retries: number
  delayMs: number
  hint: string
}

export interface LoginOptions {
  retries?: number
  retryDelayMs?: number
  onRetry?: (info: RetryInfo) => void
}

export interface AuthClientOptions {
  baseUrl?: string
  storageKey?: string
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
}

/** 鉴权类失败的英文原文翻成中文：停用、验证码无效/过期 */
function localizeAuthError(message: string): string {
  if (message.includes('account_disabled') || message.includes('账号已停用')) return DISABLED_HINT
  if (message.includes('invalid or expired verification code')) return '验证码错误或已过期，请重新获取'
  if (message.includes('password must be at least 6')) return '密码至少 6 位'
  return message
}

function retryHint(attempt: number, retries: number): string {
  return `认证服务正在唤醒（首次访问约 1 分钟），第 ${attempt}/${retries} 次重试…`
}

export class AuthClient {
  private readonly baseUrl: string
  private readonly storageKey: string
  private readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

  constructor(options: AuthClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '')
    this.storageKey = options.storageKey ?? TOKEN_STORAGE_KEY
    this.storage = options.storage ?? defaultStorage()
  }

  /** 当前 token（本地存储，未登录返回 null） */
  token(): string | null {
    return this.storage.getItem(this.storageKey)
  }

  /** 是否已持有 token */
  hasToken(): boolean {
    return this.token() !== null
  }

  /** 账号密码登录（POST /oauth/token，grant_type=password）；502/503/504 自动唤醒重试 */
  async login(username: string, password: string, options: LoginOptions = {}): Promise<string> {
    const retries = options.retries ?? DEFAULT_RETRIES
    const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS
    let lastError: AuthError | null = null
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        return await this.loginOnce(username, password)
      } catch (err) {
        lastError = err instanceof AuthError ? err : new AuthError(String(err))
        if (!lastError.waking || attempt === retries) throw lastError
        options.onRetry?.({
          attempt: attempt + 1,
          retries,
          delayMs: retryDelayMs,
          hint: retryHint(attempt + 1, retries),
        })
        await sleep(retryDelayMs)
      }
    }
    throw lastError
  }

  /** 登出（清除本地 token） */
  logout(): void {
    this.storage.removeItem(this.storageKey)
  }

  /** 账号信息（GET /userinfo，Bearer） */
  async fetchUserInfo(): Promise<UserInfo> {
    const token = this.token()
    if (!token) {
      throw new AuthError('未登录', 401)
    }
    const resp = await fetch(`${this.baseUrl}/userinfo`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!resp.ok) {
      throw new AuthError(`获取账号信息失败（HTTP ${resp.status}）`, resp.status)
    }
    const body = (await resp.json()) as Record<string, unknown>
    return {
      sub: typeof body.sub === 'string' ? body.sub : '',
      username: typeof body.username === 'string' ? body.username : '',
      email: typeof body.email === 'string' ? body.email : '',
      email_verified: body.email_verified === true,
      phone: typeof body.phone === 'string' ? body.phone : '',
      nickname: typeof body.nickname === 'string' ? body.nickname : '',
      is_active: body.is_active !== false,
      updated_at: typeof body.updated_at === 'string' ? body.updated_at : '',
    }
  }

  /** 发手机验证码（POST /oauth/sms/send，JSON phone）；同手机号 60 秒限流（429） */
  async sendSmsCode(phone: string): Promise<void> {
    const resp = await fetch(`${this.baseUrl}/oauth/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    })
    if (!resp.ok) {
      const body = await errorBody(resp)
      const message = errorMessageFrom(body, resp.status)
      if (resp.status === 429) {
        throw new AuthError('发送太频繁，稍后再试', resp.status)
      }
      throw new AuthError(localizeAuthError(message), resp.status)
    }
  }

  /** 手机验证码注册（POST /oauth/sms/register）：成功即写入本地 token 并返回 */
  async registerBySms(phone: string, code: string, password: string): Promise<string> {
    const resp = await fetch(`${this.baseUrl}/oauth/sms/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code, password }),
    })
    if (!resp.ok) {
      const body = await errorBody(resp)
      const message = errorMessageFrom(body, resp.status)
      if (resp.status === 409 || body.error === 'phone_taken') {
        throw new AuthError('这个手机号已注册过，请直接登录', 409)
      }
      if (resp.status === 400 && body.error === 'invalid_grant') {
        throw new AuthError('验证码错误或已过期，请重新获取', resp.status)
      }
      throw new AuthError(localizeAuthError(message), resp.status)
    }
    const body = (await resp.json()) as { access_token?: string }
    if (!body.access_token) {
      throw new AuthError('注册响应缺少 access_token')
    }
    this.storage.setItem(this.storageKey, body.access_token)
    return body.access_token
  }

  private async loginOnce(username: string, password: string): Promise<string> {
    const resp = await fetch(`${this.baseUrl}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'password',
        username,
        password,
      }),
    })
    if (!resp.ok) {
      const body = await errorBody(resp)
      if (resp.status === 401 || (resp.status === 400 && body.error === 'invalid_grant')) {
        throw new AuthError(CREDENTIAL_HINT, resp.status)
      }
      throw new AuthError(localizeAuthError(errorMessageFrom(body, resp.status)), resp.status)
    }
    const body = (await resp.json()) as { access_token?: string }
    if (!body.access_token) {
      throw new AuthError('登录响应缺少 access_token')
    }
    this.storage.setItem(this.storageKey, body.access_token)
    return body.access_token
  }
}

function defaultStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  if (typeof localStorage === 'undefined') {
    throw new Error('当前环境无 localStorage，请在构造 AuthClient 时传入 options.storage')
  }
  return localStorage
}

async function errorBody(resp: Response): Promise<Record<string, unknown>> {
  try {
    return (await resp.json()) as Record<string, unknown>
  } catch {
    return {}
  }
}

function errorMessageFrom(body: Record<string, unknown>, status: number): string {
  const pick = (key: string): string | undefined => (typeof body[key] === 'string' ? (body[key] as string) : undefined)
  return pick('error_description') ?? pick('error') ?? pick('message') ?? pick('detail') ?? `HTTP ${status}`
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
