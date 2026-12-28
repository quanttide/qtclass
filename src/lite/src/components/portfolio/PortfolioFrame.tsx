// 学员作品渲染器：把 qtclass 稳定契约的 Portfolio 渲染成可交互内容。
// - html：fetch 文本 → 解析开场页跳转（≤3 跳）→ 注入 <base> → 沙箱 iframe srcDoc
// - image/video：fetch 成 blob URL（绕开 FC 默认域名 attachment 对顶层导航/媒体的影响）
// - 无 hostedUrl / 死链 / 失败：给原始出处与重试，不白屏
// 纯函数见 ./portfolioFrameUtils；渲染模式移植自 qtcloud-learn lite（无凭据，各自保留副本）。
import { useEffect, useState } from 'react'
import type { Portfolio } from '../../services/portfolios'
import { fetchContentWithRetry } from '../../services/contentFetch'
import { fetchResolvedHtml, resolveContentUrl } from './portfolioFrameUtils'

function Fallback({
  message,
  sourceUrl,
  onRetry,
}: {
  message: string
  sourceUrl?: string
  onRetry?: () => void
}) {
  return (
    <div className="portfolioFrame is-fallback">
      <p className="portfolioFrameMsg">{message}</p>
      <div className="portfolioFrameActions">
        {onRetry && (
          <button type="button" className="portfolioRetryBtn" onClick={onRetry}>
            重新加载
          </button>
        )}
        {sourceUrl && (
          <a className="portfolioSourceLink" href={sourceUrl} target="_blank" rel="noopener noreferrer">
            打开原始出处 →
          </a>
        )}
      </div>
    </div>
  )
}

/** 单次加载的 HTML 帧；重试由外层改 key 重挂载，effect 内不做同步重置。 */
function HtmlFrame({ title, src, sourceUrl, onRetry }: { title: string; src: string; sourceUrl: string; onRetry: () => void }) {
  const [html, setHtml] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetchResolvedHtml(src, controller.signal)
      .then((resolved) => {
        // 相对脚本/图片从最终 HTML 目录取；注入 <base> 让 srcDoc 内相对 URL 可解析。
        const baseHref = new URL('.', resolved.src).href.replace(/"/g, '&quot;')
        const withBase = /<head[^>]*>/i.test(resolved.text)
          ? resolved.text.replace(/<head[^>]*>/i, (head) => `${head}<base href="${baseHref}">`)
          : `<base href="${baseHref}">${resolved.text}`
        setHtml(withBase)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err.message : '加载失败')
      })
    return () => controller.abort()
  }, [src])

  if (error !== '') {
    return <Fallback message={`作品内容加载失败（${error}）`} sourceUrl={sourceUrl} onRetry={onRetry} />
  }
  if (html === null) return <Fallback message="加载作品内容…" />
  return (
    <div className="portfolioFrame">
      <iframe
        className="portfolioIframe"
        srcDoc={html}
        title={title}
        sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-downloads allow-popups"
        loading="lazy"
        allow="fullscreen; autoplay"
      />
    </div>
  )
}

/** 单次加载的媒体帧；blob 在卸载时回收。 */
function MediaFrame({
  title,
  kind,
  src,
  sourceUrl,
  onRetry,
}: {
  title: string
  kind: 'image' | 'video'
  src: string
  sourceUrl: string
  onRetry: () => void
}) {
  const [objectUrl, setObjectUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let created = ''
    fetchContentWithRetry(src, { signal: controller.signal })
      .then(async (resp) => {
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
        return resp.blob()
      })
      .then((blob) => {
        created = URL.createObjectURL(blob)
        setObjectUrl(created)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err.message : '加载失败')
      })
    return () => {
      controller.abort()
      if (created !== '') URL.revokeObjectURL(created)
    }
  }, [src])

  if (error !== '') {
    return <Fallback message={`作品内容加载失败（${error}）`} sourceUrl={sourceUrl} onRetry={onRetry} />
  }
  if (objectUrl === '') return <Fallback message="加载作品内容…" />
  return (
    <div className="portfolioFrame">
      {kind === 'image' ? (
        <img className="portfolioImage" src={objectUrl} alt={title} />
      ) : (
        <video className="portfolioVideo" src={objectUrl} controls playsInline preload="metadata" aria-label={title} />
      )}
    </div>
  )
}

/** 可重试容器：递增 attempt 以 key 重挂载具体帧，触发全新加载。 */
function RetryableFrame({ work, kind, src }: { work: Portfolio; kind: 'html' | 'image' | 'video'; src: string }) {
  const [attempt, setAttempt] = useState(0)
  const retry = () => setAttempt((n) => n + 1)
  if (kind === 'image') {
    return <MediaFrame key={attempt} title={work.title} kind="image" src={src} sourceUrl={work.url} onRetry={retry} />
  }
  if (kind === 'video') {
    return <MediaFrame key={attempt} title={work.title} kind="video" src={src} sourceUrl={work.url} onRetry={retry} />
  }
  return <HtmlFrame key={attempt} title={work.title} src={src} sourceUrl={work.url} onRetry={retry} />
}

/** 按 Portfolio 的托管字段选择渲染形态。 */
export default function PortfolioFrame({ work }: { work: Portfolio }) {
  if (!work.hostedUrl) {
    if (work.linkStatus === 'dead') {
      return <Fallback message="原托管已失效 · 存档待补" sourceUrl={work.url} />
    }
    return <Fallback message="该作品暂未接入课堂内容服务，请前往原始出处查看。" sourceUrl={work.url} />
  }
  const src = resolveContentUrl(work.hostedUrl)
  if (work.contentKind === 'image') return <RetryableFrame work={work} kind="image" src={src} />
  if (work.contentKind === 'video') return <RetryableFrame work={work} kind="video" src={src} />
  return <RetryableFrame work={work} kind="html" src={src} />
}
