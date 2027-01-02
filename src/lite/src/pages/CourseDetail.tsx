import { Link, useParams } from 'react-router-dom'
import { getCourse } from '../models/course'
import { levelLabel } from '../models/level'
import { publishedLessonsOf, type Lesson } from '../models/lesson'
import { examplesOf } from '../models/example'
import { lessonPath, ROUTE_PATHS } from '../routes'

// 课程主页：简介 + 课时列表 + 示例。压入页，隐藏页签
function CourseDetail() {
  const { slug } = useParams()
  const course = slug ? getCourse(slug) : undefined

  if (!course) {
    return (
      <main>
        <div className="liteNotFound">
          <h2>课程未找到</h2>
          <Link to={ROUTE_PATHS.classroom} className="liteLink">
            返回课堂
          </Link>
        </div>
      </main>
    )
  }

  // 课时按阶段分组：连续同一阶段归一组，不分阶段的课时单独成行不带头
  const lessonGroups: { phase?: string; items: Lesson[] }[] = []
  for (const lesson of publishedLessonsOf(course.slug)) {
    const last = lessonGroups[lessonGroups.length - 1]
    if (last && last.phase === lesson.phase) last.items.push(lesson)
    else lessonGroups.push({ phase: lesson.phase, items: [lesson] })
  }
  const examples = examplesOf(course.slug)

  return (
    <main>
      <header className="lessonHero">
        {course.level && <span className="lessonKicker">{levelLabel(course.level)}</span>}
        <h1>{course.name}</h1>
        <p>{course.description}</p>
      </header>

      <article className="taskBody">
        {lessonGroups.length > 0 && (
          <section className="lessonList" aria-label="课时">
            <p className="lessonListTitle">课时</p>
            {lessonGroups.map((group) => (
              <div key={group.phase ?? 'none'} className="lessonGroup">
                {group.phase && <p className="lessonPhase">{group.phase}</p>}
                {group.items.map((lesson) => (
                  <Link key={lesson.name} to={lessonPath(lesson.name)} className="lessonLink">
                    <span>{lesson.content.title}</span>
                    <span aria-hidden="true">›</span>
                  </Link>
                ))}
              </div>
            ))}
          </section>
        )}

        {examples.length > 0 && (
          <section className="exampleList" aria-label="示例">
            <p className="lessonListTitle">示例</p>
            {examples.map((example) => (
              <a
                key={example.url}
                className="exampleLink"
                href={example.url}
                target="_blank"
                rel="noreferrer"
              >
                <span className="exampleText">
                  <span className="exampleTitle">{example.title}</span>
                  <span className="exampleNote">{example.note}</span>
                </span>
                <span className="exampleAction">{example.action} ›</span>
              </a>
            ))}
          </section>
        )}
      </article>

    </main>
  )
}

export default CourseDetail
