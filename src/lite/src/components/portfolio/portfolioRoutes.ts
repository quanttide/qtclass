// 学员作品站内路由路径（react-router）。单独成文件以满足 react-refresh 组件文件只导出组件。
import type { Portfolio } from '../../services/portfolios'

/** 学员作品 Gallery 与 Detail 的站内路径常量（与 App.tsx 将注册的路由一致）。 */
export const PORTFOLIO_GALLERY_PATH = '/learning/works'

export function portfolioDetailPath(work: Pick<Portfolio, 'learnerSlug' | 'slug'>): string | undefined {
  if (work.learnerSlug && work.slug) {
    return `${PORTFOLIO_GALLERY_PATH}/${encodeURIComponent(work.learnerSlug)}/${encodeURIComponent(work.slug)}`
  }
  return undefined
}
