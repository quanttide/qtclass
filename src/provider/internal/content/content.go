// Package content 承载仓内自持的内容数据。
// 数据文件进仓（与 site / lite 同源），本包经 go:embed 原样下发；
// 仓内是缓存不是事实源：带出处、可重建，回灌以云为准。
package content

import (
	_ "embed"
	"strconv"
)

// 内容数据文件。文件名按契约归属区分：
// courses.json 是 Studio 课程目录契约；lite-* 是 Lite 页面载荷契约。
//
//go:embed data/courses.json
var coursesJSON []byte

//go:embed data/lite-courses.json
var liteCoursesJSON []byte

//go:embed data/cohorts.json
var cohortsJSON []byte

//go:embed data/examples.json
var examplesJSON []byte

//go:embed data/lessons.json
var lessonsJSON []byte

//go:embed data/tasks.json
var tasksJSON []byte

// ContentVersion 内容载荷契约版本。
// Lite 按它判断自己能否渲染：版本不认识时页面给提示，不猜字段。
const ContentVersion = 1

// CoursesJSON 课程目录（Studio 课程目录契约，与 src/studio/assets/course_list.json 同源）。
func CoursesJSON() []byte { return coursesJSON }

// CohortsJSON 班级载荷（与 src/lite/data/cohorts.ts 同源，四个班）。
func CohortsJSON() []byte { return cohortsJSON }

// ContentJSON Lite 内容载荷：课程、班级、示例、课时、任务一次下发。
// 五份数据各自成文件便于逐条改，装配在这里做，避免重复存储。
func ContentJSON() []byte {
	body := make([]byte, 0, len(liteCoursesJSON)+len(cohortsJSON)+len(examplesJSON)+len(lessonsJSON)+len(tasksJSON)+96)
	body = append(body, `{"version":`...)
	body = append(body, strconv.Itoa(ContentVersion)...)
	body = append(body, `,"courses":`...)
	body = append(body, liteCoursesJSON...)
	body = append(body, `,"cohorts":`...)
	body = append(body, cohortsJSON...)
	body = append(body, `,"examples":`...)
	body = append(body, examplesJSON...)
	body = append(body, `,"lessons":`...)
	body = append(body, lessonsJSON...)
	body = append(body, `,"tasks":`...)
	body = append(body, tasksJSON...)
	body = append(body, '}')
	return body
}
