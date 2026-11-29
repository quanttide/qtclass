// 路由路径与链接地址的唯一来源
export const ROUTE_PATHS = {
  home: '/',
  classroom: '/classroom',
  classroomCourse: '/classroom/:slug',
  practice: '/practice',
} as const

// 班级详情页地址
export function classroomCoursePath(slug: string) {
  return `/classroom/${slug}`
}
