import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Classroom from './pages/Classroom'
import ClassroomDetail from './pages/ClassroomDetail'
import Practice from './pages/Practice'
import Layout from './components/Layout'
import RouteScrollReset from './components/RouteScrollReset'
import { ROUTE_PATHS } from './routes'
import './App.css'

// 路由表单独导出，便于在 MemoryRouter 下测试
export function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTE_PATHS.home} element={<Home />} />
      <Route path={ROUTE_PATHS.classroom} element={<Classroom />} />
      <Route path={ROUTE_PATHS.classroomCourse} element={<ClassroomDetail />} />
      <Route path={ROUTE_PATHS.practice} element={<Practice />} />
      {/* 旧价格页已并入课堂，保留跳转避免外链失效 */}
      <Route path="/prices" element={<Navigate to={ROUTE_PATHS.classroom} replace />} />
      <Route path="*" element={<Navigate to={ROUTE_PATHS.home} replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <RouteScrollReset />
      <Layout>
        <AppRoutes />
      </Layout>
    </BrowserRouter>
  )
}

export default App
