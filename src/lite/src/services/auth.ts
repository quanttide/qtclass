// 注册：包内尚未提供（下一步收进 quanttide-auth 的 AuthClient.register），
// 暂时留这一处直连 /oauth/register + 报错本地化；登录、登出、账号信息已全部走 react-quanttide-auth。
import { AuthError } from 'react-quanttide-auth'

const AUTH_BASE_URL: string = import.meta.env.VITE_QTCLOUD_AUTH_BASE_URL ?? 'http://localhost:8080'

const DEFAULT_STORAGE_KEY = 'quanttide-auth-jwt'

/** 注册（/oauth/register）：用户名 3—64 位、密码至少 6 位；成功即保存 token 返回 */
export async function registerAccount(username: string, password: string): Promise<string> {
  const resp = await fetch(`${AUTH_BASE_URL}/oauth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!resp.ok) {
    throw new AuthError(localizeRegisterError(await errorMessage(resp)), resp.status)
  }
  const body = (await resp.json()) as { access_token?: string }
  if (!body.access_token) {
    throw new AuthError('注册响应缺少 access_token')
  }
  localStorage.setItem(DEFAULT_STORAGE_KEY, body.access_token)
  return body.access_token
}

async function errorMessage(resp: Response): Promise<string> {
  try {
    const body = (await resp.json()) as { error_description?: string; error?: string }
    return body.error_description ?? body.error ?? `HTTP ${resp.status}`
  } catch {
    return `HTTP ${resp.status}`
  }
}

/** 注册报错本地化：服务端按校验口径返回英文描述，这里翻成学员看得懂的话 */
function localizeRegisterError(message: string): string {
  if (message.includes('username already registered')) return '这个用户名已被占用，换一个'
  if (message.includes('username must be 3-64')) return '用户名要 3—64 个字符'
  if (message.includes('password must be at least 6')) return '密码至少 6 位'
  if (message.includes('email already registered')) return '这个邮箱已注册过'
  if (message.includes('phone already registered')) return '这个手机号已注册过'
  return message
}
