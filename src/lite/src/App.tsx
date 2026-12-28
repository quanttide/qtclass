import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import AppBar from './components/AppBar'
import TabBar from './components/TabBar'
import { AuthProvider } from 'react-quanttide-auth'
import { SWRConfig } from 'swr'
import ContentGate from './components/ContentGate'
import { EnrollmentProvider } from './components/EnrollmentProvider'
import Classroom from './pages/Classroom'
import Learning from './pages/Learning'
import Mine from './pages/Mine'
import Profile from './pages/Profile'
import LessonDetail from './pages/LessonDetail'
import CourseDetail from './pages/CourseDetail'
import Wallet from './pages/Wallet'
import MineFeedback from './pages/MineFeedback'
import Faqs from './pages/Faqs'
import PortfolioGallery from './pages/PortfolioGallery'
import PortfolioDetail from './pages/PortfolioDetail'
import { ROUTE_PATHS } from './routes'
import './App.css'

// 路由表单独导出，便于测试
// 实践页与任务详情已下线；旧地址落入未匹配路由，重定向回课程页
// 内容闸门按页注入：只有依赖 /content 载荷的页面（课程、我的、课程主页、课时详情）被挡；
// 作品 Gallery/Detail 与 /learning 的作品分区独立取数，不经过闸门（内容服务不可用时仍可看作品）。
// 学习页自身把闸门只套在「我的班」上（见 pages/Learning.tsx）。
export function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTE_PATHS.classroom} element={<ContentGate><Classroom /></ContentGate>} />
      <Route path={ROUTE_PATHS.learning} element={<Learning />} />
      <Route path={ROUTE_PATHS.mine} element={<ContentGate><Mine /></ContentGate>} />
      <Route path={ROUTE_PATHS.profile} element={<Profile />} />
      <Route path={ROUTE_PATHS.lessonItem} element={<ContentGate><LessonDetail /></ContentGate>} />
      <Route path={ROUTE_PATHS.courseItem} element={<ContentGate><CourseDetail /></ContentGate>} />
      <Route path={ROUTE_PATHS.wallet} element={<Wallet />} />
      <Route path={ROUTE_PATHS.mineFeedback} element={<MineFeedback />} />
      <Route path={ROUTE_PATHS.mineFaqs} element={<Faqs />} />
      <Route path={ROUTE_PATHS.portfolioGallery} element={<PortfolioGallery />} />
      <Route path={ROUTE_PATHS.portfolioDetail} element={<PortfolioDetail />} />
      <Route path="*" element={<Navigate to={ROUTE_PATHS.classroom} replace />} />
    </Routes>
  )
}

// 每个应用实例独立一份 SWR 缓存：测试重挂载互不影响
const swrConfig = { provider: () => new Map() }

// 外壳：微信式顶栏 + 页签根页底部导航；课时详情与反馈为压入页
// 外壳先渲染；内容闸门在路由内按页生效（骨架 → 失败可重试），加载期间页面框架不消失
function App() {
  return (
    <SWRConfig value={swrConfig}>
      <AuthProvider>
        <BrowserRouter>
          <EnrollmentProvider>
            <div className="liteApp">
              <AppBar />
              <main className="liteMain">
                <AppRoutes />
              </main>
              <TabBar />
            </div>
          </EnrollmentProvider>
        </BrowserRouter>
      </AuthProvider>
    </SWRConfig>
  )
}

export default App
