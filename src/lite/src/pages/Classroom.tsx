// 课程页：课程清单卡（AI编程的文案与课时源自教程仓 intro 讲义；AI创意文案随漫画产线课时更新，AI办公源自 data/profile 的 hello-world 课件；训练营不在本页）
// 卡片整体导航到课程主页；卡片上只留课名、一句简介与上线状态——班级与报名归「学习」页签，课程页不再出现班级元素
// 这里放正在开的课（`/content` 里 online 的课程）；全量清单在 qtcloud-course 的课程清单里
import { Link } from 'react-router-dom'
import { allCourses, type Course } from '../models/course'
import { allLevels, levelLabel, type Level } from '../models/level'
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
function Classroom() {
  const courses = allCourses()
  const levels = allLevels()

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

        {groupsOf(courses, levels).map((key) => (
          <div key={key || 'unspecified'}>
            <h2 className="groupHead">{levelLabel(key) || '未指定学年'}</h2>
            <div className="learnGrid">
              {courses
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
      </section>
    </main>
  )
}

export default Classroom
