// PortfolioFrame 的纯函数工具：URL 解析与开场页跳转跟随。
// 单独成文件以满足 react-refresh（组件文件只导出组件）。
import { fetchContentWithRetry } from '../../services/contentFetch'
import { resolveBases } from '../../services/portfolios'

/** 相对内容路径（/learners/...）解析到 qtclass provider 基址；绝对/blob/data 地址原样返回。 */
export function resolveContentUrl(src: string): string {
  if (/^https?:\/\//i.test(src) || src.startsWith('blob:') || src.startsWith('data:')) return src
  const base = resolveBases(import.meta.env as unknown as Record<string, string | undefined>).qtclass
  return `${base.replace(/\/+$/, '')}/${src.replace(/^\/+/, '')}`
}

/**
 * 取 HTML 并跟随学员作品常见的“开场页 location.href='x.html' / meta refresh”，
 * 最多 3 跳；返回最终 URL（用于注入 <base>）与文本。
 */
export async function fetchResolvedHtml(
  src: string,
  signal?: AbortSignal,
  hops = 0,
): Promise<{ src: string; text: string }> {
  const resp = await fetchContentWithRetry(src, signal ? { signal } : undefined)
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
  const text = await resp.text()
  if (hops >= 3) return { src, text }
  const match =
    text.match(/location\.href\s*=\s*["']([^"'?#]+\.html)(?:[?#][^"']*)?["']/i) ??
    text.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]+url=([^"'>]+\.html)/i)
  if (!match?.[1]) return { src, text }
  const next = new URL(match[1], src).href
  if (next === src) return { src, text }
  return fetchResolvedHtml(next, signal, hops + 1)
}
