import { Link, useParams } from 'react-router-dom'
import ContentGate from '../components/ContentGate'
import { useContentResource } from '../components/useContentResources'
import { getCourse, type Course } from '../models/course'
import { levelLabel } from '../models/level'
import { publishedLessonsOf, type Lesson } from '../models/lesson'
import { examplesOf } from '../models/example'
import { lessonPath, ROUTE_PATHS } from '../routes'

// 课时小节：只等 /lessons；失败只在课时小节提示，课程页眉与示例照常可用
function LessonSection({ slug }: { slug: string }) {
  // 课时按阶段分组：连续同一阶段归一组，不分阶段的课时单独成行不带头
  const lessonGroups: { phase?: string; items: Lesson[] }[] = []
  for (const lesson of publishedLessonsOf(slug)) {
    const last = lessonGroups[lessonGroups.length - 1]
    if (last && last.phase === lesson.phase) last.items.push(lesson)
    else lessonGroups.push({ phase: lesson.phase, items: [lesson] })
  }
  if (lessonGroups.length === 0) return null
  return (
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
  )
}

// 示例小节：只等 /examples；失败只在示例小节提示，不挡课时列表
function ExampleSection({ slug }: { slug: string }) {
  const examples = examplesOf(slug)
  if (examples.length === 0) return null
  return (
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
  )
}

function FoundCourse({ course }: { course: Course }) {
  // 学年标签只是装饰：/levels 未到或失败时回退 key，不整页等待
  useContentResource('levels')

  return (
    <>
      <header className="lessonHero">
        {course.level && <span className="lessonKicker">{levelLabel(course.level)}</span>}
        <h1>{course.name}</h1>
        <p>{course.description}</p>
      </header>

      <article className="taskBody">
        <ContentGate resources="lessons" loadingText="正在加载课时…">
          <LessonSection slug={course.slug} />
        </ContentGate>
        <ContentGate resources="examples" loadingText="正在加载示例…">
          <ExampleSection slug={course.slug} />
        </ContentGate>
      </article>
    </>
  )
}

// 课程主页：简介 + 课时列表 + 示例。压入页，隐藏页签；只等 /courses 与自身小节资源
function CourseDetail() {
  const { slug } = useParams()
  return (
    <main>
      <ContentGate resources="courses">
        <CourseBody slug={slug} />
      </ContentGate>
    </main>
  )
}

function CourseBody({ slug }: { slug?: string }) {
  const course = slug ? getCourse(slug) : undefined
  if (!course) {
    return (
      <div className="liteNotFound">
        <h2>课程未找到</h2>
        <Link to={ROUTE_PATHS.classroom} className="liteLink">
          返回课堂
        </Link>
      </div>
    )
  }
  return <FoundCourse course={course} />
}

export default CourseDetail
