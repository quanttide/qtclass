// 内容闸门：按资源（levels / courses / classes / examples / lessons）各自等待。
// 页面只装载自己真正用到的那几份；某份失败只影响用到它的区块，其它区块照常可用。
import { useMemo, type ReactNode } from 'react'
import {
  ContentError,
  reloadResource,
  type ResourceKey,
} from '../services/content'
import { WAKING_HINT, WAKING_RETRIES, wakingRetryHint } from '../services/waking'
import { useContentResources } from './useContentResources'

function messageOf(err: unknown): string {
  if (err instanceof ContentError) {
    if (err.status === 502 || err.status === 503 || err.status === 504) {
      return WAKING_HINT
    }
    return err.message
  }
  return '内容加载失败，请检查网络后重试'
}

export function ResourceStatus({
  loadingText = '正在加载课程内容…',
  waking = false,
  attempt = 0,
  retries = WAKING_RETRIES,
  error,
  onRetry,
}: {
  loadingText?: string
  waking?: boolean
  attempt?: number
  retries?: number
  error?: unknown
  onRetry?: () => void
}) {
  if (error !== undefined) {
    return (
      <div className="contentGate" role="status">
        <p className="contentGateText">{messageOf(error)}</p>
        <button type="button" className="contentGateRetry" onClick={onRetry}>
          重新加载
        </button>
      </div>
    )
  }
  const text = waking
    ? attempt > 0
      ? wakingRetryHint(attempt, retries)
      : WAKING_HINT
    : loadingText
  return (
    <div className="contentGate" role="status">
      <p className="contentGateText">{text}</p>
    </div>
  )
}

function ContentGate({
  resources,
  loadingText = '正在加载课程内容…',
  children,
}: {
  resources: ResourceKey | ResourceKey[]
  loadingText?: string
  children: ReactNode
}) {
  const names = useMemo(
    () => (Array.isArray(resources) ? resources : [resources]),
    [resources],
  )
  const state = useContentResources(names)
  if (state.ready) return <>{children}</>
  return (
    <ResourceStatus
      loadingText={loadingText}
      waking={state.waking}
      attempt={state.attempt}
      retries={state.retries}
      error={state.error}
      onRetry={() => {
        for (const name of names) void reloadResource(name).catch(() => undefined)
      }}
    />
  )
}

export default ContentGate
