// 内容资源的 React 订阅 hooks：与 ContentGate 组件分开，遵守 fast-refresh 约束。
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import {
  ContentError,
  contentVersion,
  getResourceSnapshot,
  loadResource,
  subscribeContent,
  type ResourceKey,
  type ResourceMap,
  type ResourceSnapshot,
} from '../services/content'
import { WAKING_RETRIES } from '../services/waking'

/** 订阅单个资源：首次挂载即按需触发该资源装载 */
export function useContentResource<K extends ResourceKey>(
  name: K,
): ResourceSnapshot<ResourceMap[K]> {
  const version = useSyncExternalStore(subscribeContent, contentVersion, contentVersion)
  void version
  useEffect(() => {
    void loadResource(name).catch(() => undefined)
  }, [name])
  return getResourceSnapshot(name)
}

export interface ContentResourcesState {
  ready: boolean
  error?: ContentError
  waking: boolean
  attempt: number
  retries: number
}

/** 订阅一组资源：全部就绪才 ready；任一失败返回 error；重试中给出唤醒状态 */
export function useContentResources(names: ResourceKey[]): ContentResourcesState {
  const key = names.join('|')
  const stableNames = useMemo(() => key.split('|').filter(Boolean) as ResourceKey[], [key])
  const version = useSyncExternalStore(subscribeContent, contentVersion, contentVersion)
  void version
  useEffect(() => {
    for (const name of stableNames) void loadResource(name).catch(() => undefined)
  }, [stableNames])

  const snaps = stableNames.map((name) => getResourceSnapshot(name))
  const error = snaps.find((snap) => snap.error !== undefined)?.error
  const wakingSnap = snaps.find((snap) => snap.waking)
  const ready = error === undefined && snaps.every((snap) => snap.data !== undefined)
  return {
    ready,
    error,
    waking: wakingSnap !== undefined,
    attempt: wakingSnap?.attempt ?? 0,
    retries: wakingSnap?.retries ?? WAKING_RETRIES,
  }
}
