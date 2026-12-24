// 常见问题（压入页，隐藏页签）：读支持域已上架的问答档案，只展示问题、答案与适用条件。
// 无需登录；没找到答案的去意见反馈写原话。
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../routes'
import { FaqError, listFaqs, type Faq } from '../services/faqs'

function Faqs() {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ attempt: number; faqs: Faq[]; error: string | null } | null>(null)

  useEffect(() => {
    let alive = true
    void listFaqs()
      .then((items) => {
        if (!alive) return
        setState({ attempt, faqs: items, error: null })
      })
      .catch((err) => {
        if (!alive) return
        setState({
          attempt,
          faqs: [],
          error: err instanceof FaqError ? err.message : '常见问题加载失败，请稍后再试',
        })
      })
    return () => {
      alive = false
    }
  }, [attempt])

  const current = state && state.attempt === attempt ? state : null
  const faqs = current?.faqs ?? null
  const error = current?.error ?? null

  return (
    <main>
      <Link to={ROUTE_PATHS.mine} className="backLink">
        ← 我的
      </Link>

      {faqs === null && !error && <p className="mineHint">常见问题加载中…</p>}
      {error && (
        <div className="mineCard">
          <p className="liteError">{error}</p>
          <button type="button" className="primaryButton" onClick={() => setAttempt((n) => n + 1)}>
            重试
          </button>
        </div>
      )}

      {faqs !== null && !error && (
        <>
          {faqs.length === 0 ? (
            <div className="mineCard">
              <p className="mineHint">暂无常见问题</p>
            </div>
          ) : (
            <ul className="faqList">
              {faqs.map((faq) => (
                <li key={faq.slug} className="mineCard faqItem">
                  <h2 className="faqQuestion">{faq.question}</h2>
                  <p className="faqAnswer">{faq.answer}</p>
                  {faq.conditions.length > 0 && (
                    <ul className="faqConditions">
                      {faq.conditions.map((condition, index) => (
                        <li key={`${faq.slug}-${index}`} className="faqCondition">
                          <strong>{condition.when}</strong>
                          <span>{condition.answer}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="mineCard">
            <Link to={ROUTE_PATHS.mineFeedback} className="liteLink">
              没找到答案？去意见反馈
            </Link>
          </div>
        </>
      )}
    </main>
  )
}

export default Faqs
