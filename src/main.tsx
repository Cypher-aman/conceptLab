import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useCallback, useEffect, useState, type ComponentType } from 'react'
import { components, concepts, findConcept, lessonLink, modules, orderedConcepts, relationships,
  search, subjectLink, subjects, type Concept } from './curriculum'
import './style.css'

const KnowledgeMap = lazy(() => import('./KnowledgeMap'))
const mdx = import.meta.glob<{ default: ComponentType }>('../content/**/*.mdx')
const visualizations = import.meta.glob<{ default: ComponentType }>('./**/*.tsx')
const sectionViews = Object.fromEntries(Object.entries(mdx).map(([path, load]) => [path.slice(3), lazy(load)]))
const labViews = Object.fromEntries(components.map(component => [
  component.id, lazy(visualizations['./' + component.path.replace(/^src\//, '')]),
]))
const navigation = [['Overview', '#/'], ['Subjects', '#/subjects'], ['Knowledge map', '#/map'],
  ['Playground', '#/playground'], ['Revision', '#/revision'], ['Bookmarks', '#/bookmarks']]

function useStored<T,>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? initial }
    catch { return initial }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage may be disabled. */ } }, [key, value])
  return [value, setValue] as const
}

function LessonCard({ concept }: { concept: Concept }) {
  return <a className="panel card" href={lessonLink(concept)}>
    <span className="eyebrow">{concept.difficulty}</span>
    <h3>{concept.title}</h3><p>{concept.summary}</p><span className="action">Open lesson →</span>
  </a>
}

function App() {
  const [route, setRoute] = useState(location.hash || '#/')
  const [query, setQuery] = useState('')
  const [dark, setDark] = useStored('conceptlab-theme', matchMedia('(prefers-color-scheme: dark)').matches)
  const [bookmarks, setBookmarks] = useStored<string[]>('conceptlab-bookmarks', [])
  const [completed, setCompleted] = useStored<string[]>('conceptlab-completed', [])
  const [reading, setReading] = useStored<Record<string, number>>('conceptlab-reading', {})
  const [navOpen, setNavOpen] = useState(false)
  const [, page, subject, slug, anchor] = route.split('/')
  const active = concepts.find(concept => page === 'lesson' && concept.subjectId === subject && concept.slug === slug)
  const scrollToSection = useCallback((node: HTMLElement | null) => {
    if (node) requestAnimationFrame(() => node.scrollIntoView())
  }, [route])
  const activeSubject = subjects.find(item => item.id === subject)
  const currentIndex = active ? orderedConcepts.indexOf(active) : -1

  useEffect(() => {
    const handle = () => { setRoute(location.hash || '#/'); setQuery(''); setNavOpen(false) }
    window.addEventListener('hashchange', handle)
    return () => window.removeEventListener('hashchange', handle)
  }, [])
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light' }, [dark])
  useEffect(() => {
    document.title = active ? `${active.title} · ConceptLab` : 'ConceptLab'
    if (!anchor) window.scrollTo(0, 0)
  }, [active, anchor, route])
  useEffect(() => {
    if (!active) return
    const update = () => {
      const article = document.querySelector('article')
      if (!article) return
      const { top, height } = article.getBoundingClientRect()
      const progress = Math.min(100, Math.max(0, Math.round(100 * (innerHeight - top) / height)))
      setReading(previous => progress > (previous[active.id] ?? 0)
        ? { ...previous, [active.id]: progress } : previous)
    }
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [active, setReading])
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        document.getElementById('global-search')?.focus()
      }
      if (event.key === 'Escape') setQuery('')
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  const results = query.trim() ? search(query) : []
  const toggle = (values: string[], key: string) => values.includes(key) ? values.filter(id => id !== key) : [...values, key]
  const connectionList = active ? relationships.filter(edge => edge.source === active.id || edge.target === active.id) : []
  const resume = orderedConcepts.find(concept => !completed.includes(concept.id) && reading[concept.id]) ??
    orderedConcepts.find(concept => !completed.includes(concept.id))
  const availableSubjects = page === 'subjects' && activeSubject ? [activeSubject] : subjects

  return <>
    <header><a className="brand" href="#/"><span className="logo" aria-hidden="true">C</span>ConceptLab</a>
      <button className="menu" onClick={() => setNavOpen(!navOpen)} aria-expanded={navOpen}>Menu</button>
      <div className="search">
        <input id="global-search" type="search" aria-label="Search concepts" placeholder="Search concepts…" value={query}
          onChange={event => setQuery(event.target.value)} />
        {query.trim() && <div className="panel search-results">
          {results.length ? results.map(concept => <a key={concept.id} href={lessonLink(concept)}
            onClick={() => setQuery('')}>{concept.title}<small>{concept.summary}</small></a>) : <p>No matching concepts.</p>}
        </div>}
      </div>
      <button className="theme" onClick={() => setDark(!dark)} aria-label={dark ? 'Use light mode' : 'Use dark mode'}>
        {dark ? '☀' : '☾'}
      </button>
    </header>
    <div className="shell">
      <aside className={navOpen ? 'sidebar open' : 'sidebar'}>
        <nav aria-label="Main navigation">{navigation.map(([title, href]) =>
          <a key={href} href={href} aria-current={route === href ? 'page' : undefined}>
            <span aria-hidden="true">{['◈', '▤', '◇', '▷', '⟳', '♧'][navigation.findIndex(item => item[1] === href)]}</span>{title}
          </a>)}</nav>
        <div className="course-nav"><span className="eyebrow">CURRICULUM</span>
          {subjects.map(item => <details key={item.id} open={item.id === (subject ?? subjects[0]?.id)}>
            <summary>{item.title}</summary>
            <a href={subjectLink(item.id)}>Subject overview</a>
            {modules.filter(module => module.subjectId === item.id).map(module =>
              <details key={module.id} open={module.id === active?.moduleId || !active}>
                <summary>{module.title}</summary>
                {concepts.filter(concept => concept.subjectId === item.id && concept.moduleId === module.id)
                  .map(concept => <a key={concept.id} href={lessonLink(concept)}
                    aria-current={concept.id === active?.id ? 'page' : undefined}>{concept.title}</a>)}
              </details>)}
          </details>)}
        </div>
      </aside>
      <main>
        <Suspense fallback={<p role="status">Loading…</p>}>
        {active ? <div className="lesson-layout">
          <article>
            <div className="breadcrumb"><a href="#/subjects">Subjects</a> / <a href={subjectLink(active.subjectId)}>{activeSubject?.title}</a></div>
            <span className="eyebrow">{active.difficulty}</span>
            <h1>{active.title}</h1><p className="lead">{active.summary}</p>
            <div className="toolbar">
              <button aria-pressed={bookmarks.includes(active.id)} onClick={() => setBookmarks(toggle(bookmarks, active.id))}>
                {bookmarks.includes(active.id) ? 'Bookmarked' : 'Bookmark lesson'}
              </button>
              <button aria-pressed={completed.includes(active.id)} onClick={() => setCompleted(toggle(completed, active.id))}>
                {completed.includes(active.id) ? 'Completed' : 'Mark complete'}
              </button>
            </div>
            <label className="reading">Reading progress <progress max="100" value={reading[active.id] ?? 0} /></label>
            {active.sections.map(section => {
              const View = sectionViews[section.path]
              const key = `${active.id}/${section.id}`
              return <section key={key} id={section.id} className="lesson-section" ref={anchor === section.id ? scrollToSection : undefined}>
                <div className="section-heading"><h2>{section.title}</h2>
                  <button aria-label={`Bookmark ${section.title}`} aria-pressed={bookmarks.includes(key)}
                    onClick={() => setBookmarks(toggle(bookmarks, key))}>{bookmarks.includes(key) ? '★' : '☆'}</button>
                </div>
                <View />
              </section>
            })}
            <footer className="lesson-footer">
              {orderedConcepts[currentIndex - 1] && <a href={lessonLink(orderedConcepts[currentIndex - 1])}>← {orderedConcepts[currentIndex - 1].title}</a>}
              {orderedConcepts[currentIndex + 1] && <a href={lessonLink(orderedConcepts[currentIndex + 1])}>{orderedConcepts[currentIndex + 1].title} →</a>}
            </footer>
          </article>
          <aside className="toc">
            <nav aria-label="On this page"><h2>On this page</h2>
              {active.sections.map(section => <a key={section.id} href={lessonLink(active, section.id)}>{section.title}</a>)}
            </nav>
            {!!connectionList.length && <><h2>Related concepts</h2>
              {connectionList.map(edge => {
                const related = findConcept(edge.source === active.id ? edge.target : edge.source)
                return related && <div key={`${edge.source}-${edge.type}-${edge.target}`}>
                  <a href={lessonLink(related)}>{related.title}</a><small>{edge.description}</small>
                </div>
              })}
            </>}
          </aside>
        </div> : page === 'map' ? <><h1>Knowledge map</h1><p className="lead">Explore how concepts connect across the curriculum.</p><KnowledgeMap /></>
        : page === 'playground' ? <><h1>Playground</h1><div className="stack">{components.map(component => {
          const Lab = labViews[component.id]
          return <Lab key={component.id} />
        })}</div></>
        : page === 'bookmarks' ? <><h1>Bookmarks</h1><div className="stack">{bookmarks.length ? bookmarks.map(key => {
          const [id, section] = key.split('/')
          const concept = findConcept(id)
          if (!concept) return null
          const sectionTitle = concept.sections.find(item => item.id === section)?.title
          return <div className="panel saved" key={key}><a href={lessonLink(concept, section)}>
            {[concept.title, sectionTitle].filter(Boolean).join(' · ')}</a>
            <button onClick={() => setBookmarks(toggle(bookmarks, key))}>Remove</button></div>
        }) : <p>Bookmark a lesson or section to find it here.</p>}</div></>
        : page === 'revision' ? <><h1>Revision</h1>
          <div className="cards">{orderedConcepts.filter(concept => completed.includes(concept.id) || reading[concept.id])
            .map(concept => <LessonCard key={concept.id} concept={concept} />)}</div>
          {!orderedConcepts.some(concept => completed.includes(concept.id) || reading[concept.id]) && <p>Read or complete a lesson to add it to revision.</p>}</>
        : page === 'subjects' ? <><h1>{activeSubject?.title ?? 'Subjects'}</h1>
          {activeSubject && <p className="lead">{activeSubject.description}</p>}
          <div className="cards">{availableSubjects.map(item => <section className="panel card" key={item.id}>
            <h2><a href={subjectLink(item.id)}>{item.title}</a></h2><p>{item.description}</p>
            {modules.filter(module => module.subjectId === item.id).map(module => <div key={module.id}>
              <h3>{module.title}</h3>{concepts.filter(concept => concept.subjectId === item.id && concept.moduleId === module.id)
                .map(concept => <a className="action" key={concept.id} href={lessonLink(concept)}>{concept.title} →</a>)}
            </div>)}
            {!modules.some(module => module.subjectId === item.id) && <small>No lessons yet</small>}
          </section>)}</div></>
        : page ? <><h1>Page unavailable</h1><a href="#/">Back to overview</a></>
        : <>
          <div className="hero panel"><div className="hero-copy">
            <span className="eyebrow">YOUR COMPUTER SCIENCE CURRICULUM</span>
            <h1>See how it works.</h1>
            <p>Explore computer science through connected lessons, practical examples and simulations you can control.</p>
            {resume && <a className="primary" href={lessonLink(resume)}>{reading[resume.id] ? 'Continue learning' : 'Start learning'} →</a>}
            <a className="hero-link" href="#/subjects">Browse subjects</a>
          </div><div className="hero-art" aria-hidden="true"><i /><i /><i /><div className="hero-core">⌘</div></div></div>
          <div className="metrics panel">
            <div><strong>{subjects.length}</strong><span>Subjects</span></div>
            <div><strong>{concepts.length}</strong><span>Lessons</span></div>
            <div><strong>{components.length}</strong><span>Interactive labs</span></div>
            <div><strong>{concepts.filter(concept => completed.includes(concept.id)).length}/{concepts.length}</strong><span>Lessons completed</span></div>
          </div>
          <div className="list-heading"><h2>Explore lessons</h2><a href="#/subjects">View curriculum →</a></div>
          <div className="cards">{orderedConcepts.map(concept => <LessonCard key={concept.id} concept={concept} />)}</div>
        </>}
        </Suspense>
      </main>
    </div>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
