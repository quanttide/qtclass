// 学年字典项：课程层级取值与展示顺序由课程云后台维护，经 /levels 下发。
// Key 唯一且不可改；Course.level 存 Key；Label 缺省时展示回退 Key；
// SortOrder 决定课程页分组顺序。
import { currentLevels, hasResource } from '../services/content'

export interface Level {
  key: string
  label?: string
  sortOrder: number
}

/** 学年字典（已按 sortOrder 升序下发） */
export function allLevels(): Level[] {
  return currentLevels()
}

/** 学年展示名：字典 label 优先，缺省回退 key；字典未装载/失败时直接回退 key */
export function levelLabel(key: string): string {
  const level = hasResource('levels')
    ? currentLevels().find((item) => item.key === key)
    : undefined
  return level?.label ?? level?.key ?? key
}
