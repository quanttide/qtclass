// 课程页：课程清单卡（AI编程的文案与课时源自教程仓 intro 讲义；AI创意文案随漫画产线课时更新，AI办公源自 data/profile 的 hello-world 课件；训练营不在本页）
// 卡片整体导航到课程主页；卡片上只留课名、一句简介与上线状态——班级与报名归「学习」页签，课程页不再出现班级元素
// 这里放正在开的课（`/courses` 里 online 的课程）；全量清单在 qtcloud-course 的课程清单里
import { Link } from 'react-router-dom'
import type { Course } from '../models/course'
import { levelLabel, type Level } from '../models/level'
import { ResourceStatus } from '../components/ContentGate'
import { useContentResource } from '../components/useContentResources'
import { reloadResource } from '../services/content'
import { coursePath, ROUTE_PATHS } from '../routes'

/** 学年分组顺序：按学年字典 sortOrder 铺开，不跟随 /content 里课程的先后；
 *  字典外学年（含空值）归尾降级。 */
function groupsOf(courses: Course[], levels: Level[]): string[] {
  const present = new Set(courses.filter((course) => course.online).map((course) => course.level))
  const known = levels.filter((level) => present.has(level.key)).map((level) => level.key)
  const rest = [...present].filter((key) => !levels.some((level) => level.key === key))
  return [...known, ...rest]
}

function renderCard(course: Course) {
  return (
    <>
      <div className="courseTop">
        <h3>{course.name}</h3>
        <span className="courseStatus">已上线</span>
      </div>
      <p className="summary">{course.description}</p>
      <span className="courseHomeLink" aria-hidden="true">
        课程主页 ›
      </span>
    </>
  )
}

// 课程列表：所有课程都是实践课，不区分理论 / 实践，训练营不在本页
// 只等 /courses 与 /levels；/levels 失败时按课程里出现的学年降级分组，不拖垮课程卡
function Classroom() {
  const coursesState = useContentResource('courses')
  const levelsState = useContentResource('levels')
  const courses = coursesState.data
  const levels = levelsState.data
  const coursesFailed = courses === undefined && coursesState.error !== undefined
  const levelsPending = levels === undefined && levelsState.error === undefined
  const waiting = (courses === undefined && !coursesFailed) || levelsPending

  return (
    <main>
      <section className="courseSection" aria-labelledby="courses-title">
        <div className="sectionHead">
          <div>
            <p>Courses</p>
            <h2 id="courses-title">课程</h2>
          </div>
          {/* 报名入口只留一枚：报名、我的班与课时进度都在「学习」页签 */}
          <Link to={ROUTE_PATHS.learning} className="sectionAction">
            去报名
          </Link>
        </div>

        {coursesFailed ? (
          <ResourceStatus
            error={coursesState.error}
            onRetry={() => {
              void reloadResource('courses').catch(() => undefined)
              void reloadResource('levels').catch(() => undefined)
            }}
          />
        ) : waiting ? (
          <ResourceStatus
            waking={coursesState.waking || levelsState.waking}
            attempt={coursesState.waking ? coursesState.attempt : levelsState.attempt}
            retries={coursesState.waking ? coursesState.retries : levelsState.retries}
            onRetry={() => {
              void reloadResource('courses').catch(() => undefined)
              void reloadResource('levels').catch(() => undefined)
            }}
          />
        ) : (
          <>
            {levelsState.error && (
              <ResourceStatus
                error={levelsState.error}
                onRetry={() => void reloadResource('levels').catch(() => undefined)}
              />
            )}
            {groupsOf(courses ?? [], levels ?? []).map((key) => (
            <div key={key || 'unspecified'}>
              <h2 className="groupHead">{levelLabel(key) || '未指定学年'}</h2>
              <div className="learnGrid">
                {(courses ?? [])
                  .filter((course) => course.online && course.level === key)
                  .map((course) => (
                    <Link
                      key={course.name}
                      to={coursePath(course.slug)}
                      className="learnCard"
                      aria-label={`${course.name} 课程主页`}
                    >
                      {renderCard(course)}
                    </Link>
                  ))}
              </div>
            </div>
          ))}
          </>
        )}
      </section>
    </main>
  )
}

export default Classroom
