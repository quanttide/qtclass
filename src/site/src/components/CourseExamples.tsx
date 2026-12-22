import type { CourseExample } from '../models/classroom'

function CourseExamples({ examples }: { examples: CourseExample[] }) {
  return (
    <section id="course-examples" className="courseExamples" aria-labelledby="examples-title">
      <h2 id="examples-title">课程示例</h2>
      <div className="learnGrid customGrid">
        {examples.map(({ title, note, action, url }) => (
          <div className="learnCard" key={url}>
            <h3>{title}</h3>
            <p>{note}</p>
            <a className="primaryLink" href={url} target="_blank" rel="noreferrer">
              {action} <span aria-hidden="true">↗</span>
            </a>
          </div>
        ))}
      </div>
    </section>
  )
}

export default CourseExamples
