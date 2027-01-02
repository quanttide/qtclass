import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// 新页面从头阅读；初次加载、历史恢复和锚点定位仍交给浏览器。
function RouteScrollReset() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()
  const previousPathname = useRef(pathname)

  useLayoutEffect(() => {
    const changedPage = previousPathname.current !== pathname
    previousPathname.current = pathname

    if (changedPage && navigationType !== 'POP' && !hash) {
      window.scrollTo({ left: 0, top: 0, behavior: 'instant' })
    }
  }, [pathname, hash, navigationType])

  return null
}

export default RouteScrollReset