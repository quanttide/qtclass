import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import AppBar from './components/AppBar'
import TabBar from './components/TabBar'
import AuthProvider from './auth/AuthProvider'
import Practice from './pages/Practice'
import Classroom from './pages/Classroom'
import Mine from './pages/Mine'
import Profile from './pages/Profile'
import TaskDetail from './pages/TaskDetail'
import LessonDetail from './pages/LessonDetail'
import CourseDetail from './pages/CourseDetail'
import Feedback from './pages/Feedback'
import { ROUTE_PATHS } from './routes'
import './App.css'

// 路由表单独导出，便于测试
export function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTE_PATHS.practice} element={<Practice />} />
      <Route path={ROUTE_PATHS.classroom} element={<Classroom />} />
      <Route path={ROUTE_PATHS.mine} element={<Mine />} />
      <Route path={ROUTE_PATHS.profile} element={<Profile />} />
      <Route path={ROUTE_PATHS.taskItem} element={<TaskDetail />} />
      <Route path={ROUTE_PATHS.lessonItem} element={<LessonDetail />} />
      <Route path={ROUTE_PATHS.courseItem} element={<CourseDetail />} />
      <Route path={ROUTE_PATHS.feedback} element={<Feedback />} />
      <Route path="*" element={<Navigate to={ROUTE_PATHS.classroom} replace />} />
    </Routes>
  )
}

// 外壳：微信式顶栏 + 页签根页底部导航；任务详情与反馈为压入页
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="liteApp">
          <AppBar />
          <main className="liteMain">
            <AppRoutes />
          </main>
          <TabBar />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
