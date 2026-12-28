/**
 * 作品内容请求：学习云/FC 冷启动或实例切换时可能瞬时返回 429/502/503/504，
 * 对幂等 GET 做有限退避重试；404/400/401/403 等确定性错误立即返回，不重试。
 *
 * 移植自 qtcloud-learn lite 的同名模式（纯前端、无凭据），两个产品各自保留副本，
 * 不跨仓 import。
 */
const RETRY_STATUSES = new Set([429, 502, 503, 504])

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = (): void => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export async function fetchContentWithRetry(
  input: string,
  init?: RequestInit,
  attempts = 3,
): Promise<Response> {
  const signal = init?.signal ?? undefined
  let lastError: unknown

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    try {
      const resp = await fetch(input, init)
      if (attempt < attempts - 1 && RETRY_STATUSES.has(resp.status)) {
        await resp.body?.cancel().catch(() => undefined)
        await delay(500 * (attempt + 1), signal)
        continue
      }
      return resp
    } catch (error) {
      lastError = error
      // 用户取消或非网络类错误不重试；AbortError 直接向上抛。
      if (error instanceof DOMException && error.name === 'AbortError') throw error
      if (attempt >= attempts - 1) throw error
      await delay(500 * (attempt + 1), signal)
    }
  }
  throw lastError instanceof Error ? lastError : new Error('content fetch failed')
}
