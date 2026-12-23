// 课程页：课程清单卡（AI编程的文案与课时源自教程仓 intro 讲义；AI创意文案随漫画产线课时更新，AI办公源自 data/profile 的 hello-world 课件；训练营不在本页）
// 卡片整体导航到课程主页；卡片上只留课名、一句简介、分级与上线状态——班级与报名归「学习」页签，课程页不再出现班级元素
// 这里放正在开的课（`/content` 里 online 的课程）；全量清单在 qtcloud-course 的课程清单里
import { Link } from 'react-router-dom'
import { LEVELS } from 'quanttide-course'
import { allCourses, type Course } from '../models/course'
import { coursePath, ROUTE_PATHS } from '../routes'

/** 分级年级：默认按段位（通识大一 → 学科大二 → 领域大三 → 职业大四） */
const stageOf: Record<string, string> = { 通识: '大一', 学科: '大二', 领域: '大三', 职业: '大四' }

/**
 * 课程级年级：段位决定不了时按课程定。
 * 软件工程是领域课，但教学序列上紧跟计算机科学导论、排在学生大二这一年，
 * 所以它单独成一组「领域课程 · 大二」，不跟着领域段位去大三。
 */
const stageByCourse: Record<string, string> = { 'software-engineering': '大二' }

/** 年级先后：组与组之间先按年级排 */
const STAGE_ORDER = ['大一', '大二', '大三', '大四']

function stageOfCourse(course: Course): string {
  return stageByCourse[course.slug] ?? stageOf[course.track] ?? ''
}

interface CourseGroup {
  stage: string
  track: string
  courses: Course[]
}

/**
 * 分组 = 段位 + 年级两维：段位定顺序（通识 → 学科 → 领域 → 职业），
 * 同段位跨年级时各自成组（如领域下「大二」的软件工程与「大三」的交互设计），组间先按年级先后排。
 * 不跟随 /content 里课程的先后。
 */
function groupsOf(list: Course[]): CourseGroup[] {
  const groups = new Map<string, CourseGroup>()
  for (const course of list.filter((item) => item.online)) {
    const stage = stageOfCourse(course)
    const key = `${stage}|${course.track}`
    const group = groups.get(key) ?? { stage, track: course.track, courses: [] }
    group.courses.push(course)
    groups.set(key, group)
  }
  const stageIndex = (value: string) => {
    const i = STAGE_ORDER.indexOf(value)
    return i < 0 ? STAGE_ORDER.length : i
  }
  const trackIndex = (value: string) => {
    const i = LEVELS.indexOf(value as (typeof LEVELS)[number])
    return i < 0 ? LEVELS.length : i
  }
  return [...groups.values()].sort(
    (a, b) => stageIndex(a.stage) - stageIndex(b.stage) || trackIndex(a.track) - trackIndex(b.track),
  )
}

function renderCard(course: Course) {
  return (
    <>
      <div className="courseTop">
        <h3>{course.name}</h3>
        <span className="courseStatus">已上线</span>
        <span>{course.level}</span>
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

        {groupsOf(courses).map((group) => (
          <div key={`${group.stage}|${group.track}`}>
            <h2 className="trackHead">
              {group.track}课程{group.stage ? ` · ${group.stage}` : ''}
            </h2>
            <div className="learnGrid">
              {group.courses.map((course) => (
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
