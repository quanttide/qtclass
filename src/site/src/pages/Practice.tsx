import Markdown from '../components/Markdown'
import { stripFrontmatter } from '../utils/frontmatter'

// 实践页内容静态副本，根锚定路径与 CI 一致
const practiceModules = import.meta.glob('/data/practice/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

// 实践页：实训基地的模式介绍
function Practice() {
  const raw = practiceModules['/data/practice/index.md'] ?? ''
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

export default Practice
