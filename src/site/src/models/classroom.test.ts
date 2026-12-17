import { describe, expect, it } from 'vitest'
import { recruitingClassroomCourses, type ClassroomCourse } from './classroom'

const sampleCourses: ClassroomCourse[] = [
  {
    slug: 'open',
    name: '开放班',
    status: '招生中',
    term: '首期',
    price: '免费',
    summary: '示例摘要',
  },
  {
    slug: 'closed',
    name: '结束班',
    status: '本期已结束',
    term: '第 1 期',
    price: '99 元起',
    summary: '示例摘要',
  },
]

describe('招生中的班级', () => {
  it('只返回状态为招生中的班级', () => {
    expect(recruitingClassroomCourses(sampleCourses).map((course) => course.slug)).toEqual(['open'])
  })

  it('没有班级招生时返回空数组', () => {
    expect(recruitingClassroomCourses([sampleCourses[1]])).toEqual([])
  })
})
