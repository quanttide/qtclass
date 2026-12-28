// 学员作品卡片：有完整两级 slug 时走站内压入页（/learning/works/:learner/:work），
// 否则回退原始第三方链接（新标签打开），保证缺 slug 的旧数据也可点。
import { Link } from 'react-router-dom'
import type { Portfolio } from '../../services/portfolios'
import { portfolioDetailPath } from './portfolioRoutes'

/** 卡片类型/状态标签。 */
function KindTag({ kind, linkStatus }: { kind?: string; linkStatus?: string }) {
  const label =
    kind === 'html' ? '可互动' : kind === 'image' ? '图片' : kind === 'video' ? '视频' : '链接'
  const dead = linkStatus === 'dead'
  return (
    <span className={`portfolioKindTag${dead ? ' is-dead' : ''}`}>
      {dead ? '已失效' : label}
    </span>
  )
}

export default function PortfolioCard({ work }: { work: Portfolio }) {
  const detailPath = portfolioDetailPath(work)
  const body = (
    <>
      <div className="portfolioCardTop">
        <h3 className="portfolioCardTitle">{work.title}</h3>
        <KindTag kind={work.contentKind} linkStatus={work.linkStatus} />
      </div>
      {work.note ? <p className="portfolioCardNote">{work.note}</p> : null}
      <div className="portfolioCardMeta">
        <span className="portfolioCardClass">{work.className || work.classId}</span>
        {work.state ? <span className="portfolioCardState">{work.state}</span> : null}
      </div>
      <span className="portfolioCardCta">{detailPath ? '查看作品 →' : '前往原始出处 →'}</span>
    </>
  )

  if (detailPath) {
    return (
      <Link className="portfolioCard" to={detailPath} aria-label={`查看作品：${work.title}`}>
        {body}
      </Link>
    )
  }
  return (
    <a
      className="portfolioCard"
      href={work.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`在新标签打开原始出处：${work.title}`}
    >
      {body}
    </a>
  )
}
