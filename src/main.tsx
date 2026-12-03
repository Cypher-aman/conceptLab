import PacketLab, { usesPacketLab } from './labs/PacketLab'
import BrowserLab from './labs/BrowserLab'
import LessonLab from './labs/LessonLab'
import { getLessonLabs } from './labs/network'
import CourseJourney, { hasCourseJourney } from './network/CourseJourney'
import NetworkJourney, { hasNetworkJourney } from './network/NetworkJourney'
import PhotoJourney from './stories/PhotoJourney'
import LessonConnections from './map/LessonConnections'
import './map/map.css'
import VisualLesson from './stories/VisualLesson'
import { isTopic } from './stories/lessons'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  Suspense,
  useCallback,
  lazy,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react'
import {
  components,
  concepts,
  findConcept,
  lessonLink,
  modules,
  orderedConcepts,
  search,
  subjectLink,
  subjects,
  type Concept,
} from './curriculum'
import Plate from './Plate'
import { design } from './lessonDesign'
import './style.css'

const MapView = lazy(() => import('./KnowledgeMap'))
const mdx = import.meta.glob<{ default: ComponentType }>('../content/**/*.mdx')
const labModules = import.meta.glob<{ default: ComponentType }>([
  './*.tsx',
  '!./Plate.tsx',
  '!./main.tsx',
])
const sections = Object.fromEntries(
  Object.entries(mdx).map(([path, load]) => [path.slice(3), lazy(load)]),
)
const labs = Object.fromEntries(
  components.map((c) => [
    c.id,
    lazy(labModules[c.path.replace(/^src\//, './')]),
  ]),
)
function useStored<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem('conceptlab-' + key) || 'null') ??
        initial
      )
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem('conceptlab-' + key, JSON.stringify(value))
    } catch {
      /* Browser storage is optional. */
    }
  }, [key, value])
  return [value, set] as const
}
function toggle(list: string[], item: string) {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}
const subjectName = (c: Concept) =>
  subjects.find((s) => s.id === c.subjectId)?.title
const question = (c: Concept) => design[c.id]?.question ?? c.title

function SearchBox() {
  const [query, set] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        ref.current?.focus()
      }
      if (e.key === 'Escape') set('')
    }
    const clear = () => set('')
    window.addEventListener('keydown', key)
    window.addEventListener('hashchange', clear)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('hashchange', clear)
    }
  }, [])
  const results = query.trim() ? search(query) : []
  return (
    <div
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set('')
      }}
    >
      <label>
        <span aria-hidden="true">⌕</span>
        <input
          ref={ref}
          aria-label="Search lessons"
          placeholder="Search lessons"
          type="search"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {query.trim() && (
        <div className="results">
          {results.map((c) => (
            <a key={c.id} href={lessonLink(c)} onClick={() => set('')}>
              {c.title}
              <small>{subjectName(c)}</small>
            </a>
          ))}
          {!results.length && <p>No matching lessons.</p>}
        </div>
      )}
    </div>
  )
}
function LessonRow({
  c,
  complete = false,
}: {
  c: Concept
  complete?: boolean
}) {
  return (
    <a className="lesson-row" href={lessonLink(c)}>
      <div className="thumbnail">
        <Plate kind={c.slug} compact />
      </div>
      <div>
        <small>
          {subjectName(c)} / {c.difficulty}
        </small>
        <h3>{c.title}</h3>
        <p>{question(c)}</p>
      </div>
      <span
        className="arrow"
        aria-label={complete ? 'Completed' : 'Open lesson'}
      >
        {complete ? '✓' : '↗'}
      </span>
    </a>
  )
}
function homeFeature(last: string, completed: string[]) {
  return (
    orderedConcepts.find((c) => c.id === last && !completed.includes(c.id)) ??
    orderedConcepts.find(
      (c) => c.slug === 'array-memory' && !completed.includes(c.id),
    ) ??
    orderedConcepts.find((c) => !completed.includes(c.id)) ??
    orderedConcepts[0]
  )
}
function Home({ last, completed }: { last: string; completed: string[] }) {
  const feature = homeFeature(last, completed)
  return (
    <>
      <div className="page-kicker">Course notebook</div>
      <div className="title-row">
        <h1>
          Learning studio<span>.</span>
        </h1>
        <a className="subtle-link" href="#/revision">
          {completed.length} lessons completed ↗
        </a>
      </div>
      {feature && (
        <section className="feature">
          <div className="feature-copy">
            <small>
              {subjectName(feature)} <i>/</i> {feature.title}
            </small>
            <h2>{question(feature)}</h2>
            <p>{design[feature.id]?.outcome ?? feature.summary}</p>
            <a className="primary" href={lessonLink(feature)}>
              {last === feature.id ? 'Continue lesson' : 'Open lesson'} →
            </a>
            <p><a className="atlas-link" href="#/map">Find your topic on the roadmap →</a></p>
          </div>
          <a
            className="feature-plate"
            href={lessonLink(feature)}
            aria-label={'Explore ' + feature.title}
          >
            <Plate kind={feature.slug} />
          </a>
        </section>
      )}
      <div className="home-columns">
        <section>
          <div className="section-bar">
            <h2>Lessons</h2>
            <a href="#/subjects">Course index ↗</a>
          </div>
          {orderedConcepts.map((c) => (
            <LessonRow c={c} key={c.id} complete={completed.includes(c.id)} />
          ))}
        </section>
        <section className="margin-notes">
          <div className="section-bar">
            <h2>Experiments</h2>
          </div>
          {components.map((lab) => (
            <a key={lab.id} href={'#/playground/' + lab.id}>
              <span className="indicator">↳</span>
              {lab.title}
              <span>↗</span>
            </a>
          ))}
          <a className="map-link" href="#/map">
            Explore the learning roadmap →
          </a>
        </section>
      </div>
    </>
  )
}
function Lab({ id }: { id: string }) {
  const View = labs[id]
  const dialog = useRef<HTMLDialogElement>(null)
  const [expanded, setExpanded] = useState(false)
  const inline = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [mount] = useState(() => document.createElement('div'))
  useEffect(() => {
    const target = expanded ? host.current : inline.current
    target?.append(mount)
    if (expanded) dialog.current?.showModal()
  }, [expanded, mount])
  if (!View) return null
  return (
    <section className="lab-frame">
      <div className="lab-caption">
        <strong>{components.find((l) => l.id === id)?.title}</strong>
        <button onClick={() => setExpanded(true)}>Expand ↗</button>
      </div>
      <div ref={inline} />
      <dialog
        ref={dialog}
        onClose={() => setExpanded(false)}
        aria-label="Expanded experiment"
      >
        <div className="lab-caption">
          <b>Experiment</b>
          <button onClick={() => dialog.current?.close()}>Close ×</button>
        </div>
        <div ref={host} />
      </dialog>
      {createPortal(
        <Suspense fallback={<p>Loading experiment…</p>}>
          <View />
        </Suspense>,
        mount,
      )}
    </section>
  )
}
function Recall({ c }: { c: Concept }) {
  const data = design[c.id]
  if (!data) return <a href={lessonLink(c)}>Review {c.title} →</a>
  return (
    <section className="recall">
      <small>Check your understanding</small>
      <h3>{data.challenge}</h3>
      <details>
        <summary>Compare your reasoning</summary>
        <p>{data.answer}</p>
      </details>
    </section>
  )
}
type ReaderState = {
  bookmarks: string[]
  completed: string[]
  reading: Record<string, number>
  save: (key: string) => void
  finish: (id: string) => void
}
function Lesson({
  c,
  anchor,
  state,
  record,
}: {
  c: Concept
  anchor?: string
  state: ReaderState
  record: (key: string, progress: number) => void
}) {
  const info = design[c.id]
  const article = useRef<HTMLElement>(null)
  const target = anchor || 'opening'
  const photoJourney = c.slug === 'network-layers'
  const networkJourney = hasNetworkJourney(c.slug)
  const lessonLabs = getLessonLabs(c.slug)
  const hasGuide = Boolean(lessonLabs) || photoJourney || networkJourney || hasCourseJourney(c.slug) || isTopic(c.slug)
  useEffect(() => {
    const section = document.getElementById(target)
    const notes = section?.closest('details.lesson-notes')
    if (notes instanceof HTMLDetailsElement) notes.open = true
    if (anchor) section?.scrollIntoView({ block: 'start' })
  }, [target, c.id, anchor])
  useEffect(() => {
    const update = () => {
      if (!article.current) return
      const rect = article.current.getBoundingClientRect()
      record(
        c.id,
        Math.min(
          100,
          Math.max(
            1,
            Math.round(((innerHeight - rect.top) / rect.height) * 100),
          ),
        ),
      )
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [c.id, record])
  const saveButton = (key: string, label: string) => (
    <button
      aria-label={label}
      aria-pressed={state.bookmarks.includes(key)}
      onClick={() => state.save(key)}
    >
      {state.bookmarks.includes(key) ? '★ Saved' : '☆ Save'}
    </button>
  )
  const moduleLessons = orderedConcepts.filter(
    (lesson) => lesson.subjectId === c.subjectId && lesson.moduleId === c.moduleId,
  )
  const modulePosition = moduleLessons.indexOf(c)
  return (
    <article ref={article} className="focus-reader">
      <section id="opening" className="lesson-intro focus-intro">
        <a href={subjectLink(c.subjectId)}>{subjectName(c)}</a>
        <h1>{photoJourney ? 'What happens when you hit send?' : question(c)}</h1>
        <p className="lead">{photoJourney
          ? 'Follow one photo from your screen to Maya’s. See the seven jobs the OSI model describes, one action at a time.'
          : info?.outcome ?? c.summary}</p>
        {saveButton(c.id, 'Save lesson')}
      </section>
      {(c.slug === 'troubleshooting' || c.slug === 'http') ? (
        <BrowserLab key={c.id} initialProblem={c.slug === 'http' ? 'cache' : 'server'} />
      ) : usesPacketLab(c.slug) ? <PacketLab key={c.id} slug={c.slug} /> : lessonLabs && <LessonLab key={c.id} cases={lessonLabs} />}
      {hasGuide && (
        <div id="visual-guide">
          {hasCourseJourney(c.slug) && <CourseJourney key={c.id} slug={c.slug} />}
          {photoJourney && <PhotoJourney key={c.id} />}
          {networkJourney && <NetworkJourney key={c.id} slug={c.slug} />}
          {isTopic(c.slug) && <VisualLesson key={c.id} topic={c.slug} />}
        </div>
      )}
      <LessonConnections id={c.id} />
      <details key={c.id} className="lesson-notes" open={!hasGuide}>
        <summary>Read the lesson notes</summary>
          {c.sections.map((s) => {
            const View = sections[s.path]
            return (
              <section className="chapter" id={s.id} key={s.id}>
                <div className="chapter-heading">
                  <h2>{s.title}</h2>
                  {saveButton(c.id + '/' + s.id, 'Save ' + s.title)}
                </div>
                {s.id === (info?.labSection ?? c.sections[0].id) &&
                  c.visualizations.map((id) => (
                    <details className="tech-detail" key={id}>
                      <summary>Open the technical experiment</summary>
                      <Lab id={id} />
                    </details>
                  ))}
                <div className="prose">
                  <View />
                </div>
              </section>
            )
          })}
      </details>
          <div id="recall">
            <Recall c={c} />
          </div>
          <button
            className="primary"
            aria-pressed={state.completed.includes(c.id)}
            onClick={() => state.finish(c.id)}
          >
            {state.completed.includes(c.id)
              ? '✓ Completed'
              : 'Mark lesson complete'}
          </button>
          <footer className="adjacent">
            {modulePosition > 0 && (
              <a href={lessonLink(moduleLessons[modulePosition - 1])}>
                ← {moduleLessons[modulePosition - 1].title}
              </a>
            )}
            {modulePosition + 1 < moduleLessons.length && (
              <a href={lessonLink(moduleLessons[modulePosition + 1])}>
                {moduleLessons[modulePosition + 1].title} →
              </a>
            )}
          </footer>
    </article>
  )
}
function Index({ subject }: { subject?: string }) {
  const selected = subjects.find((s) => s.id === subject)
  return (
    <>
      <div className="page-kicker">Curriculum</div>
      <h1>
        {selected?.title ?? 'Course index'}
        <span>.</span>
      </h1>
      {selected ? (
        <>
          <p className="lead">{selected.description}</p>
          {modules
            .filter((m) => m.subjectId === subject)
            .map((m) => (
              <section key={m.id}>
                <h2>{m.title}</h2>
                {orderedConcepts
                  .filter((c) => c.subjectId === subject && c.moduleId === m.id)
                  .map((c) => (
                    <LessonRow c={c} key={c.id} />
                  ))}
              </section>
            ))}
          {!concepts.some((c) => c.subjectId === subject) && (
            <p className="empty">This subject has no published lessons yet.</p>
          )}
        </>
      ) : (
        <div className="subject-grid">
          {subjects.map((s) => (
            <a key={s.id} href={subjectLink(s.id)}>
              <small>
                {concepts.filter((c) => c.subjectId === s.id).length} lessons
              </small>
              <h2>{s.title} ↗</h2>
              <p>{s.description}</p>
            </a>
          ))}
        </div>
      )}
    </>
  )
}
function Playground({ id }: { id?: string }) {
  const selected = components.find((l) => l.id === id) ?? components[0]
  const lesson =
    selected && concepts.find((c) => c.visualizations.includes(selected.id))
  return (
    <>
      <div className="page-kicker">Interactive models</div>
      <h1>
        Experiment bench<span>.</span>
      </h1>
      <div className="bench">
        <nav>
          {components.map((l) => (
            <a
              href={'#/playground/' + l.id}
              key={l.id}
              aria-current={l.id === selected?.id ? 'page' : undefined}
            >
              {l.title} →
            </a>
          ))}
        </nav>
        {selected && (
          <div>
            {lesson && (
              <>
                <h2>{question(lesson)}</h2>
                <p>
                  {design[lesson.id]?.outcome ?? lesson.summary}{' '}
                  <a href={lessonLink(lesson)}>Read the lesson ↗</a>
                </p>
              </>
            )}
            {lesson && isTopic(lesson.slug) ? (
              <>
                <VisualLesson key={lesson.id} topic={lesson.slug} />
                <details key={selected.id} className="tech-detail">
                  <summary>Explore the technical controls</summary>
                  <Lab id={selected.id} />
                </details>
              </>
            ) : (
              <Lab key={selected.id} id={selected.id} />
            )}
          </div>
        )}
      </div>
    </>
  )
}
const nav = [
  ['Studio', ''],
  ['Course index', 'subjects'],
  ['Experiments', 'playground'],
  ['Roadmap', 'map'],
  ['Revision', 'revision'],
  ['Saved', 'bookmarks'],
]
function App() {
  const [route, setRoute] = useState(location.hash || '#/')
  const [, page, subject, slug, anchor] = route.split('/')
  const [bookmarks, setBookmarks] = useStored<string[]>('bookmarks', [])
  const [completed, setCompleted] = useStored<string[]>('completed', [])
  const [reading, setReading] = useStored<Record<string, number>>('reading', {})
  const [last, setLast] = useStored('last-lesson', '')
  const [dark, setDark] = useStored('theme', false)
  const active = concepts.find(
    (c) => page === 'lesson' && c.subjectId === subject && c.slug === slug,
  )
  useEffect(() => {
    const change = () => setRoute(location.hash || '#/')
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    document.title =
      (active?.title ?? nav.find((n) => n[1] === page)?.[0] ?? 'Studio') +
      ' · ConceptLab'
    if (!anchor) window.scrollTo(0, 0)
    if (active) setLast(active.id)
  }, [route, anchor, active, page, setLast])
  const record = useCallback(
    (id: string, p: number) =>
      setReading((previous) =>
        p > (previous[id] ?? 0) ? { ...previous, [id]: p } : previous,
      ),
    [setReading],
  )
  const state = {
    bookmarks,
    completed,
    reading,
    save: (key: string) => setBookmarks((b) => toggle(b, key)),
    finish: (id: string) => setCompleted((v) => toggle(v, id)),
  }
  let view: ReactNode
  if (active)
    view = <Lesson c={active} anchor={anchor} state={state} record={record} />
  else if (!page) view = <Home last={last} completed={completed} />
  else if (page === 'subjects') view = <Index subject={subject} />
  else if (page === 'playground') view = <Playground id={subject} />
  else if (page === 'map') view=<MapView mode={subject} item={slug} stop={anchor}/>
  else if (page === 'revision') {
    const studied = orderedConcepts.filter(
      (c) => reading[c.id] || completed.includes(c.id),
    )
    view = (
      <>
        <div className="page-kicker">Retrieval practice</div>
        <h1>
          Revision desk<span>.</span>
        </h1>
        {studied.length ? (
          studied.map((c) => (
            <div className="review-item" key={c.id}>
              <a href={lessonLink(c)}>{c.title} ↗</a>
              <Recall c={c} />
            </div>
          ))
        ) : (
          <p className="empty">
            Open a lesson to add its recall question here.{' '}
            <a href="#/subjects">Browse lessons →</a>
          </p>
        )}
      </>
    )
  } else if (page === 'bookmarks')
    view = (
      <>
        <div className="page-kicker">Your notebook</div>
        <h1>
          Saved pages<span>.</span>
        </h1>
        {!bookmarks.length && (
          <p className="empty">
            Use ☆ Save beside a lesson or section to keep it here.{' '}
            <a href="#/subjects">Browse lessons →</a>
          </p>
        )}
        {bookmarks.map((key) => {
          const [id, s] = key.split('/')
          const c = findConcept(id)
          return (
            c && (
              <div className="saved-row" key={key}>
                <a href={lessonLink(c, s)}>
                  {c.title}
                  {s
                    ? ' / ' +
                      (c.sections.find((section) => section.id === s)?.title ??
                        s)
                    : ''}
                </a>
                <button onClick={() => state.save(key)}>Remove</button>
              </div>
            )
          )
        })}
      </>
    )
  else
    view = (
      <>
        <h1>Page unavailable</h1>
        <a href="#/">Return to studio</a>
      </>
    )
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <div className="app-header">
      <header className="mast">
        <a className="wordmark" href="#/">
          <span className="logo" aria-hidden="true">
            ≋
          </span>
          ConceptLab
        </a>
        <SearchBox />
        <button
          className="theme"
          aria-label={dark ? 'Use light theme' : 'Use dark theme'}
          onClick={() => setDark(!dark)}
        >
          {dark ? '☀' : '◐'}
        </button>
      </header>
      <nav className="top-nav" aria-label="Main navigation">
        {nav.map(([name, key]) => (
          <a
            key={name}
            href={'#/' + key}
            aria-current={
              page === key || (page === 'lesson' && key === 'subjects')
                ? 'page'
                : undefined
            }
          >
            {name}
          </a>
        ))}
      </nav>
      </div>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p role="status">Opening notebook…</p>}>
          {view}
        </Suspense>
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
