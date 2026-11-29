import { Link, useParams } from 'react-router-dom'
import Markdown from '../components/Markdown'
import { classroomContent } from '../models/classroom'
import { ROUTE_PATHS } from '../routes'

// 班级详情：按 slug 渲染宣传册静态副本，未知 slug 给回到课堂的出口
function ClassroomDetail() {
  const { slug = '' } = useParams()
  const content = classroomContent(slug)

  if (!content) {
    return (
      <main>
        <div className="not-found">
          <h2>内容未找到</h2>
          <p>这个班级可能已经结束或变更，请回到课堂查看当前招生信息。</p>
          <Link className="back-link" to={ROUTE_PATHS.classroom}>
            返回课堂
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main>
      <nav className="lesson-nav">
        <Link className="back-link" to={ROUTE_PATHS.classroom}>
          ← 返回课堂
        </Link>
      </nav>
      <article className="lesson-content">
        <div className="lesson-body">
          <Markdown>{content}</Markdown>
        </div>
      </article>
    </main>
  )
}

export default ClassroomDetail
