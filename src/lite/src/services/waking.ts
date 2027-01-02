// 冷启动唤醒口径（身份云与内容服务共用）：502/503/504 视为服务正在唤醒，
// 自动重试 3 次、每次间隔约 3 秒；重试耗尽才把错误交给页面。
export const WAKING_HINT = '认证服务正在唤醒（首次访问约 1 分钟），请稍后重试'
export const WAKING_RETRIES = 3
export const WAKING_RETRY_DELAY_MS = 3000

export interface RetryInfo {
  attempt: number
  retries: number
  delayMs: number
  hint: string
}

export function isWakingStatus(status?: number): boolean {
  return status === 502 || status === 503 || status === 504
}

export function wakingRetryHint(attempt: number, retries: number = WAKING_RETRIES): string {
  return `认证服务正在唤醒（首次访问约 1 分钟），第 ${attempt}/${retries} 次重试…`
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export interface WakingRetryOptions {
  retries?: number
  retryDelayMs?: number
  isWaking: (error: unknown) => boolean
  onRetry?: (info: RetryInfo) => void
}

/** 对可唤醒错误做有限重试；最后一次失败直接抛出原始错误 */
export async function retryOnWaking<T>(
  run: () => Promise<T>,
  options: WakingRetryOptions,
): Promise<T> {
  const retries = options.retries ?? WAKING_RETRIES
  const retryDelayMs = options.retryDelayMs ?? WAKING_RETRY_DELAY_MS
  let lastError: unknown
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await run()
    } catch (error) {
      lastError = error
      if (!options.isWaking(error) || attempt === retries) throw error
      options.onRetry?.({
        attempt: attempt + 1,
        retries,
        delayMs: retryDelayMs,
        hint: wakingRetryHint(attempt + 1, retries),
      })
      await sleep(retryDelayMs)
    }
  }
  throw lastError instanceof Error ? lastError : new Error('服务正在唤醒，请稍后重试')
}
