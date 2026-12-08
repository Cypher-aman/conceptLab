import { useRef, useState } from 'react'
import { connections, courseEntries, courses } from './courseData'
import type { CourseKey } from './courseData'

function Branch({ title, topics, onChoose, before = false }: {
  title: string; topics: CourseKey[]; onChoose: (key: CourseKey) => void; before?: boolean
}) {
  return (
    <div className={before ? 'atlas-before' : 'atlas-after'}>
      <p>{title}</p>
      {topics.length ? <div>{topics.map(key => (
        <button type="button" key={key} onClick={() => onChoose(key)}>
          <span aria-hidden="true">{before ? '↖' : '↗'}</span>{courses[key].name}
        </button>
      ))}</div> : <div className="atlas-empty">{before ? 'Start here' : 'End of this path'}</div>}
    </div>
  )
}

export function Atlas() {
  const [selected, setSelected] = useState<CourseKey>('sys')
  const index = useRef<HTMLDivElement>(null)
  const course = courses[selected]
  const before = connections.filter(([, to]) => to === selected).map(([from]) => from)
  const after = connections.filter(([from]) => from === selected).map(([, to]) => to)

  function follow(key: CourseKey) {
    setSelected(key)
    index.current?.querySelector<HTMLButtonElement>(`[data-subject="${key}"]`)?.focus({ preventScroll: true })
  }

  return (
    <section id="atlas" className="home-feature atlas-section" aria-labelledby="atlas-heading">
      <div className="wrap atlas-layout">
        <header className="feature-heading">
          <h2 id="atlas-heading">The Atlas.</h2>
          <p className="sub">Follow a subject back to its foundations or forward to what it unlocks.</p>
        </header>
        <div className="atlas-study">
          <div className="atlas-story" aria-live="polite">
            <div className="atlas-branches">
              <Branch title="Learn first" topics={before} onChoose={follow} before />
              <div className="home-atlas-focus"><p>Subject</p><h3>{course.name}</h3></div>
              <Branch title="Leads to" topics={after} onChoose={follow} />
            </div>
            <div className="atlas-reading"><p>Sample lectures</p><div>{course.lectures.slice(0, 2).map(item => <span key={item.title}>{item.title}</span>)}</div></div>
          </div>
          <div className="home-atlas-index" ref={index} role="group" aria-label="Choose a subject">
            {courseEntries.map(([key, item]) => <button type="button" key={key} data-subject={key}
              aria-pressed={selected === key} onClick={() => setSelected(key)}>{item.name}</button>)}
          </div>
        </div>
      </div>
    </section>
  )
}
