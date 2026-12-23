// 学年字典项：课程层级取值与展示顺序由课程云后台维护，经 /content v4 下发。
// Key 唯一且不可改；Course.level 存 Key；Label 缺省时展示回退 Key；
// SortOrder 决定课程页分组顺序。
import { currentContent } from '../services/content'

export interface Level {
  key: string
  label?: string
  sortOrder: number
}

/** 学年字典（已按 sortOrder 升序下发） */
export function allLevels(): Level[] {
  return currentContent().levels
}

/** 学年展示名：字典 label 优先，缺省回退 key */
export function levelLabel(key: string): string {
  const level = allLevels().find((item) => item.key === key)
  return level?.label ?? level?.key ?? key
}
