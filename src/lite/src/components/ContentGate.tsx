// 内容闸门：装载 provider 内容期间给骨架，失败给提示与重试——不白屏，也不拿旧数据凑。
// 只挡内容，不挡登录态：匿名照常浏览，认证仍在 AuthProvider。
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ContentError, hasContent, loadContent, reloadContent } from '../services/content'

type State =
  | { phase: 'loading' }
  | { phase: 'ready' }
  | { phase: 'failed'; message: string }

function messageOf(err: unknown): string {
  if (err instanceof ContentError) {
    if (err.status === 502 || err.status === 503 || err.status === 504) {
      return '内容服务正在唤醒，稍后再试'
    }
    return err.message
  }
  return '内容加载失败，请检查网络后重试'
}

function ContentGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => (hasContent() ? { phase: 'ready' } : { phase: 'loading' }))

  // 装载只经 promise 回调改状态：effect 体内同步 setState 会触发级联渲染
  const load = useCallback(() => {
    void loadContent().then(
      () => setState({ phase: 'ready' }),
      (err: unknown) => setState({ phase: 'failed', message: messageOf(err) }),
    )
  }, [])

  const retry = useCallback(() => {
    setState({ phase: 'loading' })
    void reloadContent().then(
      () => setState({ phase: 'ready' }),
      (err: unknown) => setState({ phase: 'failed', message: messageOf(err) }),
    )
  }, [])

  useEffect(() => {
    if (!hasContent()) {
      load()
    }
  }, [load])

  if (state.phase === 'ready') {
    return <>{children}</>
  }

  return (
    <div className="contentGate" role="status">
      {state.phase === 'loading' ? (
        <p className="contentGateText">正在加载课程内容…</p>
      ) : (
        <>
          <p className="contentGateText">{state.message}</p>
          <button type="button" className="contentGateRetry" onClick={retry}>
            重新加载
          </button>
        </>
      )}
    </div>
  )
}

export default ContentGate
