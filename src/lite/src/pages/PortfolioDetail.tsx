// 学员作品 Detail：页内直接体验作品（压入页，无底部 TabBar）。
// 取档案（getPortfolio）后交给 PortfolioFrame 按 contentKind 渲染
// （html→fetch+srcdoc、图片/视频→blob）；失败给原始出处与重试，不白屏。
// 数据不经过内容闸门：内容服务不可用时，深链直达作品仍可打开。
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import useSWR from 'swr'
import { getPortfolio, PortfolioError } from '../services/portfolios'
import PortfolioFrame from '../components/portfolio/PortfolioFrame'
import { ROUTE_PATHS } from '../routes'

export default function PortfolioDetail() {
  const { learnerSlug = '', workSlug = '' } = useParams()
  const [attempt, setAttempt] = useState(0)
  const { data: work, error, isLoading, mutate } = useSWR(
    learnerSlug && workSlug ? `portfolio:detail:${learnerSlug}:${workSlug}` : null,
    () => getPortfolio(learnerSlug, workSlug),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )

  const backLink = (
    <Link className="portfolioSourceLink" to={ROUTE_PATHS.portfolioGallery}>
      回到作品集
    </Link>
  )

  if (isLoading) {
    return (
      <main>
        <p className="portfolioEmpty">加载作品…</p>
      </main>
    )
  }

  if (error || !work) {
    const notFound = error instanceof PortfolioError && error.status === 404
    return (
      <main>
        <p className="portfolioEmpty">{notFound ? '作品不存在或已下架' : '作品暂时没加载，请稍后再试'}</p>
        <div className="portfolioFrameActions">
          {!notFound && (
            <button type="button" className="portfolioRetryBtn" onClick={() => void mutate()}>
              重新加载
            </button>
          )}
          {backLink}
        </div>
      </main>
    )
  }

  const meta = [work.learnerName ? `学员：${work.learnerName}` : '', work.className ? `班级：${work.className}` : '']
    .filter(Boolean)
    .join(' · ')

  return (
    <main>
      <h2 className="portfolioDetailTitle">{work.title}</h2>
      <p className="portfolioDetailMeta">{[work.className, work.state].filter(Boolean).join(' · ')}</p>

      <PortfolioFrame key={attempt} work={work} />

      {work.note ? <p className="portfolioDetailNote">{work.note}</p> : null}
      {meta ? <p className="portfolioDetailMeta">{meta}</p> : null}

      <div className="portfolioDetailActions">
        {/* 无托管/死链时页内回退卡已带原始出处入口，这里只给已托管作品补底部出处 */}
        {work.url && work.hostedUrl ? (
          <a className="portfolioSourceLink" href={work.url} target="_blank" rel="noopener noreferrer">
            打开原始出处 →
          </a>
        ) : null}
        <button type="button" className="portfolioRetryBtn" onClick={() => setAttempt((n) => n + 1)}>
          重新加载
        </button>
      </div>
    </main>
  )
}
