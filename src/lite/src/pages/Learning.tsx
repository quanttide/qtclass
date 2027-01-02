// 学习页：报名之后的事都在这。
import { useAuth } from '../auth/state'
// 一个学员可能同时报了几个班（AI编程 / AI办公 / AI创意 / AI写作 / 生产实习），所以按班逐条列：
// 每个班自己的进度、自己的待续课时、自己的标记动作，不拿「最近一条报名」代表全部。
// 报名名单来自 EnrollmentProvider（学习云 /enrollments）；课时进度走 services/progress.ts，
// 以 SWR 按「登录态 + 报名 id」缓存——换班、退出、换号自然换 key；
// 班级名与课时清单来自 provider 的 /classes、/courses、/lessons（按资源按需装载）。
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import useSWR from 'swr'
import ContentGate from '../components/ContentGate'
import LoginDialog from '../components/LoginDialog'
import { useEnrollments } from '../components/enrollmentContext'
import PortfolioSection from '../components/portfolio/PortfolioSection'
import { allClasses, classById, CLASS_STATUS_LABEL } from '../models/class'
import { getCourse } from '../models/course'
import { publishedLessonsOf } from '../models/lesson'
import {
  enrollmentIdOf,
  getProgress,
  markLesson,
  ProgressError,
  type EnrollmentProgress,
} from '../services/progress'
import { EnrollmentError, type Enrollment } from '../services/enrollments'
import { coursePath, lessonPath, ROUTE_PATHS } from '../routes'

/** 一个班最多先列几个待续课时：AI编程一期有 16 个课时，全铺出来会把页面撑爆 */
const PENDING_LIMIT = 3

/** 报名顺序：最近报的排前面（老载荷没有 createdAt，退回原序） */
function newestFirst(rows: Enrollment[]): Enrollment[] {
  return [...rows].sort((a, b) => createdAtOf(b) - createdAtOf(a))
}

function createdAtOf(row: Enrollment): number {
  const at = Date.parse(row.createdAt)
  return Number.isNaN(at) ? 0 : at
}

// 一个班一块：课程 / 期次 / 状态 + 进度条 + 待续课时（含标记学完）。
// 每个班各持一份进度缓存与标记状态，班与班之间互不串。
function ClassPlan({ enrollment }: { enrollment: Enrollment }) {
  const { token } = useAuth()
  const id = enrollmentIdOf(enrollment)
  const cls = classById(enrollment.classId)
  const course = cls ? getCourse(cls.course) : undefined

  const progressKey = token ? `learning:progress:${token}:${id}` : null
  const {
    data: progress,
    error: progressError,
    mutate: putProgress,
  } = useSWR<EnrollmentProgress>(
    progressKey,
    () => getProgress(token as string, id),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )

  const [marking, setMarking] = useState<string | null>(null)
  const [markError, setMarkError] = useState<string | null>(null)

  const doneLessons = useMemo(() => progress?.lessons ?? [], [progress])
  // 只认本期课时清单里的完成项：服务端多记的课时不会把「还剩」算成负数
  const lessons = cls ? publishedLessonsOf(cls.course) : []
  const doneInCourse = lessons.filter((lesson) => doneLessons.includes(lesson.name))
  const pendingLessons = lessons.filter((lesson) => !doneLessons.includes(lesson.name))
  const shownLessons = pendingLessons.slice(0, PENDING_LIMIT)
  const hiddenCount = pendingLessons.length - shownLessons.length

  const markDone = useCallback(
    async (lessonSlug: string) => {
      if (!token) return
      const before: EnrollmentProgress = { enrollmentId: id, lessons: doneLessons }
      const after: EnrollmentProgress = { enrollmentId: id, lessons: [...doneLessons, lessonSlug] }

      setMarking(lessonSlug)
      setMarkError(null)
      // 先把课时移出待续清单：慢网下也要立刻看见反馈；失败再滚回服务端已知进度
      void putProgress(after, { revalidate: false })
      try {
        const updated = await markLesson(token, id, lessonSlug, 'done')
        // 服务端回进度就以服务端为准；只回空正文时保留本地这条，下次刷新自然校正
        if (updated) void putProgress(updated, { revalidate: false })
      } catch (err) {
        void putProgress(before, { revalidate: false })
        setMarkError(err instanceof ProgressError ? err.message : '进度没更新成功，请稍后再试')
      } finally {
        setMarking(null)
      }
    },
    [token, id, doneLessons, putProgress],
  )

  return (
    <li className="learningClassItem learningClassPlan">
      <div className="learningClassHead">
        <span className="learningClassText">
          <strong>{course?.name ?? (cls ? cls.course : '课程信息还没下发')}</strong>
          <small>{cls?.name ?? enrollment.classId}</small>
        </span>
        {cls && (
          <span className={`classBadge ${cls.status}`}>{CLASS_STATUS_LABEL[cls.status]}</span>
        )}
      </div>

      <p className="learningSummary">
        已完成 {doneInCourse.length} 个课时，还剩 {pendingLessons.length} 个
      </p>
      {lessons.length > 0 && (
        <div
          className="learningProgress"
          role="progressbar"
          aria-label={`${course?.name ?? '本期'}课时进度`}
          aria-valuemin={0}
          aria-valuemax={lessons.length}
          aria-valuenow={doneInCourse.length}
        >
          <span
            className="learningProgressFill"
            style={{ width: `${Math.round((doneInCourse.length / lessons.length) * 100)}%` }}
          />
        </div>
      )}

      {/* 进度读不到不挡页面：按「全未学」显示，并说明这不是真实进度 */}
      {progressError && <p className="learningEmpty">进度暂时读不到，先按未学显示</p>}
      {markError && <p className="liteError">{markError}</p>}

      {lessons.length === 0 ? (
        <p className="learningEmpty">这一期的课时还没上架</p>
      ) : pendingLessons.length === 0 ? (
        <p className="learningEmpty">这一期的课时都学完了</p>
      ) : (
        <>
          <ul className="learningLessonList">
            {shownLessons.map((lesson) => (
              <li key={lesson.name} className="learningLessonItem">
                <Link to={lessonPath(lesson.name)} className="learningLessonLink">
                  {lesson.content.title}
                </Link>
                <button
                  type="button"
                  className="learningLessonButton"
                  disabled={marking === lesson.name}
                  onClick={() => void markDone(lesson.name)}
                >
                  {marking === lesson.name ? '标记中…' : '标记学完'}
                </button>
              </li>
            ))}
          </ul>
          {hiddenCount > 0 && course && (
            <p className="learningMore">
              还有 {hiddenCount} 个待上，去{' '}
              <Link to={coursePath(course.slug)}>{course.name}课程主页</Link> 看全部
            </p>
          )}
        </>
      )}
    </li>
  )
}

// 可报名的班：招生中且当前用户还没报名。按班级列（班级记录没有所属课程字段，不按课程过滤）。
// 只等 /classes：班级未装载时不会读模型；失败只在「可报名的班」区块提示。
function RecruitingClasses() {
  const { token } = useAuth()
  const { rows, enroll } = useEnrollments()
  const [loginOpen, setLoginOpen] = useState(false)
  const [enrolling, setEnrolling] = useState<string | null>(null)
  const [enrollError, setEnrollError] = useState<{ classId: string; message: string } | null>(null)

  const enrolledClassIds = useMemo(() => new Set(rows.map((row) => row.classId)), [rows])
  const recruiting = useMemo(
    () => allClasses().filter((cls) => cls.status === 'recruiting' && !enrolledClassIds.has(cls.id)),
    [enrolledClassIds],
  )

  const handleEnroll = async (classId: string) => {
    if (!token) {
      setLoginOpen(true)
      return
    }
    setEnrolling(classId)
    setEnrollError(null)
    try {
      await enroll(classId)
    } catch (err) {
      setEnrollError({
        classId,
        message: err instanceof EnrollmentError ? err.message : '报名没成功，请稍后再试',
      })
    } finally {
      setEnrolling(null)
    }
  }

  if (recruiting.length === 0) return null

  return (
    <div className="recruitingClasses">
      <h2 className="groupHead">可报名的班</h2>
      {recruiting.map((cls) => (
        <div key={cls.id} className="classRow">
          <div className="classTop">
            <h2>{cls.name}</h2>
            <span className={`classStatus ${cls.status}`}>{CLASS_STATUS_LABEL[cls.status]}</span>
          </div>
          {cls.start && (
            <p className="classField">
              <span className="classFieldLabel">开班</span>
              {cls.start}
            </p>
          )}
          {cls.quota && (
            <p className="classField">
              <span className="classFieldLabel">限额</span>
              {cls.quota}
            </p>
          )}
          {cls.window && (
            <p className="classField">
              <span className="classFieldLabel">报名窗口</span>
              {cls.window}
            </p>
          )}
          {enrollError?.classId === cls.id && <p className="liteError">{enrollError.message}</p>}
          <button
            type="button"
            className="classEnrollButton"
            disabled={enrolling === cls.id}
            onClick={() => void handleEnroll(cls.id)}
          >
            {enrolling === cls.id ? '报名中…' : token ? '报名' : '登录后报名'}
          </button>
          {cls.note && <p className="classMeta">{cls.note}</p>}
          {cls.sections?.map((section) => (
            <div key={section.label} className="classSection">
              <p className="classSectionLabel">{section.label}</p>
              <ul className="classSectionList">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
      {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)} />}
    </div>
  )
}

function Learning() {
  const { token } = useAuth()
  // 名单与报名动作同源（EnrollmentProvider）：报名写进名单，我的班立刻接得住
  const { rows } = useEnrollments()
  const enrollments = useMemo(() => newestFirst(rows), [rows])

  return (
    <main>
      <section className="courseSection" aria-labelledby="learning-title">
        <div className="sectionHead">
          <div>
            <p>Learning</p>
            <h2 id="learning-title">学习</h2>
          </div>
          <Link to={ROUTE_PATHS.classroom} className="sectionAction">
            去课程页
          </Link>
        </div>

        {/* 我的班：一个班一块，各自的进度与待续课时。只在有报名时等班级/课程/课时 */}
        <h2 className="groupHead">我的班</h2>
        {enrollments.length === 0 ? (
          <p className="learningEmpty">{token ? '还没报名' : '登录后可报名下面的班'}</p>
        ) : (
          <ContentGate resources={['classes', 'courses', 'lessons']}>
            <ul className="learningClassList">
              {enrollments.map((row) => (
                <ClassPlan key={enrollmentIdOf(row)} enrollment={row} />
              ))}
            </ul>
          </ContentGate>
        )}

        <ContentGate resources="classes">
          <RecruitingClasses />
        </ContentGate>
      </section>

      {/* 学员作品（结果段）：独立取数，内容服务不可用时也能看作品 */}
      <PortfolioSection />
    </main>
  )
}

export default Learning
