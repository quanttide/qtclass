// Package content 承载仓内自持的内容数据。
// 数据文件进仓（与 site / lite 同源），本包经 go:embed 原样下发；
// 仓内是缓存不是事实源：带出处、可重建，回灌以云为准。
package content

import (
	_ "embed"
)

//go:embed data/courses.json
var coursesJSON []byte

//go:embed data/cohorts.json
var cohortsJSON []byte

// CoursesJSON 课程目录（Studio 课程目录契约，与 src/studio/assets/course_list.json 同源）。
func CoursesJSON() []byte { return coursesJSON }

// CohortsJSON 班级载荷（与 src/lite/data/cohorts.ts 同源，四个班）。
func CohortsJSON() []byte { return cohortsJSON }
