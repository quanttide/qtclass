import { Link, useParams } from 'react-router-dom'
import Markdown from '../components/Markdown'
import CourseExamples from '../components/CourseExamples'
import { classroomContent, classroomExamples } from '../models/classroom'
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

  const examples = classroomExamples(slug)
  return (
    <main>
      <nav className="lesson-nav classroomNav">
        <Link className="back-link" to={ROUTE_PATHS.classroom}>
          ← 返回课堂
        </Link>
        {examples.length > 0 && (
          <a className="back-link" href="#course-examples">查看课程示例</a>
        )}
      </nav>
      <article className="lesson-content">
        <div className="lesson-body">
          <Markdown>{content}</Markdown>
        </div>
        {examples.length > 0 && <CourseExamples examples={examples} />}
      </article>
    </main>
  )
}

export default ClassroomDetail
