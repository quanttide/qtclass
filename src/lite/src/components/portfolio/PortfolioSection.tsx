// 学习 Tab 的「学员作品」分区：独立取数（不经过内容闸门），
// 只铺前几张作品卡与「查看全部」；加载/失败在段内消化，不拖垮上半屏「我的班」。
import { Link } from 'react-router-dom'
import useSWR from 'swr'
import { listPortfolios } from '../../services/portfolios'
import { ROUTE_PATHS } from '../../routes'
import PortfolioCard from './PortfolioCard'

/** 分区内先展示几件：学习页首屏不堆作品，其余去 Gallery 看 */
const SHOWN_LIMIT = 6

export default function PortfolioSection() {
  const { data, error, isLoading, mutate } = useSWR('portfolios:list', () => listPortfolios(), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })
  const works = data ?? []
  const shown = works.slice(0, SHOWN_LIMIT)

  return (
    <section className="portfolioSection" aria-labelledby="learning-works-title">
      <div className="portfolioSectionHead">
        <h2 id="learning-works-title">学员作品</h2>
        <Link to={ROUTE_PATHS.portfolioGallery} className="portfolioSectionMore">
          查看全部
        </Link>
      </div>
      <p className="portfolioSectionHint">同学们在课堂里做出的可玩作品</p>

      {isLoading ? (
        <div className="portfolioGrid" aria-label="学员作品加载中">
          {[0, 1, 2].map((index) => (
            <div key={index} className="portfolioCard is-skeleton" aria-hidden="true">
              <span className="portfolioSkeletonLine" />
              <span className="portfolioSkeletonLine" />
              <span className="portfolioSkeletonLine" />
            </div>
          ))}
        </div>
      ) : error ? (
        <>
          <p className="portfolioEmpty">作品列表暂时没加载，请稍后再试</p>
          <button type="button" className="portfolioRetryBtn" onClick={() => void mutate()}>
            重新加载
          </button>
        </>
      ) : works.length === 0 ? (
        <p className="portfolioEmpty">还没有学员作品。</p>
      ) : (
        <div className="portfolioGrid">
          {shown.map((work) => (
            <PortfolioCard key={work.id || `${work.learnerSlug ?? ''}/${work.slug ?? work.title}`} work={work} />
          ))}
        </div>
      )}
    </section>
  )
}
