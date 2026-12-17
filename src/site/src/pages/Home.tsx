import { Link } from 'react-router-dom'
import Markdown from '../components/Markdown'
import { recruitingClassroomCourses } from '../models/classroom'
import { ROUTE_PATHS } from '../routes'
import { stripFrontmatter } from '../utils/frontmatter'

// 首页内容静态副本（源自宣传册 qtclass/index.md），根锚定路径与 CI 一致
const homeModules = import.meta.glob('/data/home/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

// 首页：量潮课堂介绍与校企合作，正文剥 frontmatter 后渲染
function Home() {
  const raw = homeModules['/data/home/index.md'] ?? ''
  const recruiting = recruitingClassroomCourses()
  return (
    <main>
      <p className="homeClassStatus">
        {recruiting.length > 0 ? (
          <>
            <strong>当前开放：</strong>
            {recruiting.map((course, index) => (
              <span key={course.slug}>
                {index > 0 && '、'}
                {course.name}
              </span>
            ))}
            。
          </>
        ) : (
          <strong>当前暂无招生中的班。</strong>
        )}{' '}
        <Link to={ROUTE_PATHS.classroom}>
          {recruiting.length > 0 ? '查看招生信息' : '查看课程介绍'}
        </Link>
      </p>
      <article className="lesson-content">
        <div className="lesson-body">
          <Markdown>{stripFrontmatter(raw)}</Markdown>
        </div>
      </article>
    </main>
  )
}

export default Home
