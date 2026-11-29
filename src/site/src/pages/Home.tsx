import Markdown from '../components/Markdown'
import { stripFrontmatter } from '../utils/frontmatter'

// 首页内容静态副本（源自宣传册 qtclass/index.md），根锚定路径与 CI 一致
const homeModules = import.meta.glob('/data/home/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

// 首页：量潮课堂介绍与校企合作，正文剥 frontmatter 后渲染
function Home() {
  const raw = homeModules['/data/home/index.md'] ?? ''
  return (
    <main>
      <article className="lesson-content">
        <div className="lesson-body">
          <Markdown>{stripFrontmatter(raw)}</Markdown>
        </div>
      </article>
    </main>
  )
}

export default Home
