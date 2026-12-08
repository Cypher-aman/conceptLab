import { useLayoutEffect, useRef, useState } from 'react'
import { lessonLink, orderedConcepts, subjectLink } from '../curriculum'
import { labLink } from '../labs/explorerRoutes'
import { courseEntries } from './courseData'

const topics = [
  'The layered model of networks', 'TCP handshakes and reliability', 'Load balancing',
  'Caching', 'Attention in transformers', 'Retrieval for AI models', 'CPU scheduling',
  'Database indexes', 'Divide and conquer', 'Binary search', 'How HTTPS keeps secrets', 'Containers', 'Consensus',
]

export function CourseIndex() {
  const [active, setActive] = useState<(typeof courseEntries)[number][1]>()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal()
  }, [active])

  return (
    <section id="courses" aria-labelledby="courses-heading">
      <div className="wrap">
        <header className="course-heading">
          <h2 id="courses-heading">All of computing.</h2>
          <p>Twelve subjects. Short lectures of 25 to 35 minutes, and every one ends in a lab.</p>
        </header>
        <div className="course-index">
          {courseEntries.map(([key, item]) => (
            <button className="course" type="button" key={key} aria-haspopup="dialog" onClick={() => {
              if (active === item) dialog.current?.showModal()
              else setActive(item)
            }}>
              <strong>{item.splitAfter ? <>{item.splitAfter}<br />{item.name.slice(item.splitAfter.length + 1)}</> : item.name}</strong>
              <span className="course-count">{item.count}{item.splitAfter ? <br /> : ' '}lectures</span>
            </button>
          ))}
        </div>
        <p className="course-topics">{topics.map((topic, index) => <span key={topic}>{index > 0 && <> <i aria-hidden="true">/</i> </>}{topic}</span>)}</p>
        <p className="course-catalog-link"><a href="#/subjects">Browse the course catalog ↗</a></p>
        <dialog ref={dialog} className="course-dialog" aria-labelledby="course-title">
          {active && <>
            <form method="dialog"><button className="btn o sm" autoFocus>Close</button></form>
            <p className="eyebrow">Sample syllabus</p><h3 id="course-title">{active.name}</h3>
            <ol>{active.lectures.map(({ title, minutes, concept }) => {
              const entry = concept && orderedConcepts.find(item => item.slug === concept)
              return <li key={title}><strong>{title}</strong><small>{minutes} min lecture</small>
                {entry && <a href={concept === 'merge-sort' ? labLink(entry) : lessonLink(entry)} onClick={() => dialog.current?.close()}>
                  {concept === 'merge-sort' ? 'Open the merge-sort lab' : 'Read the lesson'}
                </a>}
              </li>
            })}</ol>
            {active.subject && <p className="course-dialog-link"><a href={subjectLink(active.subject)}
              onClick={() => dialog.current?.close()}>Browse this subject ↗</a></p>}
          </>}
        </dialog>
      </div>
    </section>
  )
}
