// 学员作品 Gallery：全部公开作品的清单页（压入页）。
// 筛选（班级 / 类型）写进 URL query，可分享、可后退；数据走 qtclass provider 稳定接口
// （services/portfolios.ts），不经过内容闸门——内容服务不可用时仍可逛作品。
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import useSWR from 'swr'
import { listPortfolios } from '../services/portfolios'
import PortfolioCard from '../components/portfolio/PortfolioCard'

const KIND_LABEL: Record<string, string> = { html: '可互动', image: '图片', video: '视频' }

function kindLabel(kind: string): string {
  return KIND_LABEL[kind] ?? '链接'
}

function kindOf(kind?: string): string {
  return kind && KIND_LABEL[kind] ? kind : 'link'
}

export default function PortfolioGallery() {
  const [params, setParams] = useSearchParams()
  const { data, error, isLoading, mutate } = useSWR('portfolios:list', () => listPortfolios(), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })
  const works = useMemo(() => data ?? [], [data])

  const classes = useMemo(() => {
    const seen = new Map<string, string>()
    for (const work of works) {
      if (work.classId) seen.set(work.classId, work.className || work.classId)
    }
    return [...seen.entries()].map(([id, name]) => ({ id, name }))
  }, [works])

  const kinds = useMemo(() => {
    const seen = new Set<string>()
    for (const work of works) seen.add(kindOf(work.contentKind))
    return [...seen]
  }, [works])

  const classFilter = params.get('class') ?? ''
  const kindFilter = params.get('kind') ?? ''
  const filtered = works.filter(
    (work) =>
      (!classFilter || work.classId === classFilter) &&
      (!kindFilter || kindOf(work.contentKind) === kindFilter),
  )

  const setFilter = (key: 'class' | 'kind', value: string) => {
    const next = new URLSearchParams(params)
    if (value === '') next.delete(key)
    else next.set(key, value)
    setParams(next)
  }

  const clearFilters = () => {
    const next = new URLSearchParams(params)
    next.delete('class')
    next.delete('kind')
    setParams(next)
  }

  return (
    <main>
      <section className="courseSection" aria-labelledby="gallery-title">
        <div className="sectionHead">
          <div>
            <p>Works</p>
            <h2 id="gallery-title">学员作品</h2>
          </div>
        </div>
        {!isLoading && !error && (
          <p className="portfolioCount">共 {works.length} 件 · 点开卡片直接体验</p>
        )}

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
          <>
            <div className="portfolioFilters" aria-label="作品筛选">
              <div className="portfolioFilterRow" role="group" aria-label="按班级筛选">
                <span className="portfolioFilterLabel">班级</span>
                <button
                  type="button"
                  className={`portfolioChip${classFilter === '' ? ' is-active' : ''}`}
                  aria-pressed={classFilter === ''}
                  onClick={() => setFilter('class', '')}
                >
                  全部
                </button>
                {classes.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`portfolioChip${classFilter === item.id ? ' is-active' : ''}`}
                    aria-pressed={classFilter === item.id}
                    onClick={() => setFilter('class', item.id)}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
              <div className="portfolioFilterRow" role="group" aria-label="按类型筛选">
                <span className="portfolioFilterLabel">类型</span>
                <button
                  type="button"
                  className={`portfolioChip${kindFilter === '' ? ' is-active' : ''}`}
                  aria-pressed={kindFilter === ''}
                  onClick={() => setFilter('kind', '')}
                >
                  全部
                </button>
                {kinds.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className={`portfolioChip${kindFilter === kind ? ' is-active' : ''}`}
                    aria-pressed={kindFilter === kind}
                    onClick={() => setFilter('kind', kind)}
                  >
                    {kindLabel(kind)}
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <>
                <p className="portfolioEmpty">这个筛选下还没有作品</p>
                <button type="button" className="portfolioRetryBtn" onClick={clearFilters}>
                  清除筛选
                </button>
              </>
            ) : (
              <div className="portfolioGrid">
                {filtered.map((work) => (
                  <PortfolioCard key={work.id || `${work.learnerSlug ?? ''}/${work.slug ?? work.title}`} work={work} />
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  )
}
