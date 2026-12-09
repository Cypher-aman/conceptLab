import { lessonLink, subjectLink, type Concept } from '../curriculum'

export type ReaderLink = { id: string; title: string }

export function ReaderOpening({
  lesson, subject, summary, coursePosition, courseTotal, lead, practice, saved, onSave, onShare,
}: {
  lesson: Concept
  subject: string
  summary: string
  coursePosition: number
  courseTotal: number
  lead?: ReaderLink
  practice: ReaderLink
  saved: boolean
  onSave: () => void
  onShare: () => void
}) {
  return (
    <header id="opening" className="lesson-opening">
      <nav aria-label="Breadcrumb">
        <a href="#/subjects">Courses</a><span aria-hidden="true"> / </span>
        <a href={subjectLink(lesson.subjectId)}>{subject}</a>
      </nav>
      {coursePosition > 0 && <p className="lesson-kicker">Lesson {coursePosition} of {courseTotal}</p>}
      <h1>{lesson.title}</h1>
      <p className="lesson-deck">{summary}</p>
      <div className="lesson-opening-actions">
        {lead && <a className="lesson-pill lesson-pill-primary" href={lessonLink(lesson, lead.id)}>{lead.title} ↓</a>}
        <a className={`lesson-pill${lead ? '' : ' lesson-pill-primary'}`} href={lessonLink(lesson, practice.id)}>{practice.title} ↓</a>
        <button className="lesson-pill lesson-share-trigger" type="button" onClick={onShare}>✦ Share card</button>
        <button className="lesson-pill lesson-pill-quiet" type="button" aria-pressed={saved} onClick={onSave}>
          {saved ? '★ Lesson saved' : '☆ Save lesson'}
        </button>
      </div>
    </header>
  )
}

export function ReaderSidebar({
  lesson, links, anchor, progress,
}: {
  lesson: Concept
  links: ReaderLink[]
  anchor?: string
  progress: number
}) {
  const contents = (
    <nav aria-label="Lesson sections">
      {links.map(({ id, title }, index) => (
        <a key={id} href={lessonLink(lesson, id)} aria-current={anchor === id ? 'location' : undefined}>
          <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><span>{title}</span>
        </a>
      ))}
    </nav>
  )
  return (
    <aside className="reader-sidebar lesson-contents">
      <details className="mobile-contents">
        <summary>On this page</summary>
        {contents}
      </details>
      <div className="desktop-contents">
        <h2>On this page</h2>
        {contents}
      </div>
      <div className="lesson-reading-progress">
        <div><span>Reading progress</span><strong>{progress}%</strong></div>
        <progress aria-label="Reading progress" max={100} value={progress} />
      </div>
    </aside>
  )
}

export function ReaderFinish({
  previous, next, completed, onFinish,
}: {
  previous?: Concept
  next?: Concept
  completed: boolean
  onFinish: () => void
}) {
  return (
    <footer className="lesson-finish">
      <button className="lesson-pill lesson-pill-primary" type="button" aria-pressed={completed} onClick={onFinish}>
        {completed ? '✓ Lesson complete' : 'Mark lesson complete'}
      </button>
      {(previous || next) && <nav aria-label="Adjacent lessons">
        {previous && <a href={lessonLink(previous)}><span>Previous lesson</span><strong>← {previous.title}</strong></a>}
        {next && <a href={lessonLink(next)}><span>Next lesson</span><strong>{next.title} →</strong></a>}
      </nav>}
    </footer>
  )
}
