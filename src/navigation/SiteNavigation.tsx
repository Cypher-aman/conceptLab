import { useEffect, useRef, useState } from 'react'
import { concepts, lessonLink, search, subjectLink, subjects } from '../curriculum'
import { explorerTopics, labLink } from '../labs/explorerRoutes'
import './navigation.css'

type Link = { title: string; description: string; href: string }
const groups: { label: string; eyebrow: string; intro: string; keys: string[]; links: Link[] }[] = [
  { label: 'Learn', eyebrow: 'BUILD YOUR FOUNDATION', intro: 'Big ideas, made clear.', keys: ['subjects', 'lesson'], links: [
    { title: 'All courses', description: 'Find your next subject', href: '#/subjects' },
    { title: 'Computer Networks', description: 'Follow data across the internet', href: '#/subjects/computer-networks' },
    { title: 'Programming', description: 'Understand how code works', href: '#/subjects/programming' },
  ] },
  { label: 'Explore', eyebrow: 'LEARN BY DOING', intro: 'Go beyond the explanation.', keys: ['playground', 'map'], links: [
    { title: 'Interactive labs', description: 'Experiment with real concepts', href: '#/playground' },
    { title: 'The Atlas', description: 'See how ideas connect', href: '#/map' },
  ] },
  { label: 'Your learning', eyebrow: 'MAKE IT YOURS', intro: 'Keep your momentum going.', keys: ['revision', 'bookmarks', 'studio', 'plans'], links: [
    { title: 'Study plans', description: 'Make space for learning', href: '#/plans' },
    { title: 'Progress', description: 'See how far you’ve come', href: '#/studio' },
    { title: 'Revision', description: 'Make knowledge stick', href: '#/revision' },
    { title: 'Saved', description: 'Return to what caught your eye', href: '#/bookmarks' },
  ] },
]
const destinations = groups.flatMap(group => group.links)

function NavIcon({ kind }: { kind: string }) {
  const paths: Record<string, React.ReactNode> = {
    courses: <><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16M12 8h5M12 12h5"/></>,
    networks: <><circle cx="12" cy="5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M11 7 6 16m7-9 5 9M7 18h10"/></>,
    programming: <><path d="m9 7-5 5 5 5M15 7l5 5-5 5m-2-13-2 16"/></>,
    labs: <><path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8"/></>,
    atlas: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-4 4-4 14 0 18M12 3c4 4 4 14 0 18"/></>,
    plans: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m3 0h2m-8 3h3"/></>,
    progress: <><path d="M4 20V12m6 8V7m6 13v-6m4 6V4"/></>,
    revision: <><path d="M19 8a8 8 0 1 0 1 7M19 3v5h-5M12 8v5l3 2"/></>,
    saved: <path d="M6 4h12v17l-6-4-6 4z"/>,
    lesson: <><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></>,
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind] ?? paths.lesson}</svg>
}
const iconFor = (title: string) => ({ 'All courses': 'courses', 'Computer Networks': 'networks', 'Programming': 'programming', 'Interactive labs': 'labs', 'The Atlas': 'atlas', 'Study plans': 'plans', 'Progress': 'progress', 'Revision': 'revision', 'Saved': 'saved' } as Record<string, string>)[title] ?? 'lesson'

function Chevron({ direction = 'down' }: { direction?: 'down' | 'right' }) {
  return <svg className={`nav-chevron nav-chevron-${direction}`} viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d={direction === 'down' ? 'M4.5 6.25 8 9.75l3.5-3.5' : 'm6.25 4.5 3.5 3.5-3.5 3.5'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
}

export function SiteNavigation({ page }: { page: string }) {
  const [open, setOpen] = useState<string | null>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearHover = () => { if (hoverTimer.current) clearTimeout(hoverTimer.current) }
  useEffect(() => {
    const dismiss = (event: KeyboardEvent) => { if (event.key === 'Escape') { clearHover(); setOpen(null) } }
    const route = () => { clearHover(); setOpen(null) }
    window.addEventListener('keydown', dismiss)
    window.addEventListener('hashchange', route)
    return () => { clearHover(); window.removeEventListener('keydown', dismiss); window.removeEventListener('hashchange', route) }
  }, [])
  return <nav className="site-navigation" aria-label="Main navigation" onMouseLeave={() => { clearHover(); setOpen(null) }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { clearHover(); setOpen(null) } }}>
    <a className="site-nav-home" href="#/">Home</a>
    {groups.map(group => <div className="site-nav-group" key={group.label} onMouseEnter={() => { clearHover(); if (window.matchMedia('(hover: hover)').matches) hoverTimer.current = setTimeout(() => setOpen(group.label), open ? 90 : 250) }}>
      <button className="site-nav-trigger" aria-expanded={open === group.label} aria-controls={`nav-${group.keys[0]}`} aria-current={group.keys.includes(page) ? 'page' : undefined} onClick={() => { clearHover(); setOpen(value => value === group.label ? null : group.label) }}>{group.label}<Chevron/></button>
      {open === group.label && <div className="site-nav-panel" id={`nav-${group.keys[0]}`}>
        <div className="nav-panel-header"><div><span>STACKUNFOLD / {group.label.toUpperCase()}</span><h2>{group.label === 'Learn' ? 'Learn something new.' : group.label === 'Explore' ? 'See it in action.' : 'Keep your place.'}</h2></div></div>
        <div className="nav-panel-body"><div className="site-nav-links"><span className="nav-column-label">{group.label === 'Learn' ? 'START LEARNING' : group.label === 'Explore' ? 'EXPLORE' : 'YOUR SPACE'}</span>{group.links.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(null)}><span className="nav-link-icon"><NavIcon kind={iconFor(link.title)}/></span><span className="nav-link-copy"><strong>{link.title}</strong><small>{link.description}</small></span><Chevron direction="right"/></a>)}</div>
        <div className="nav-secondary"><span className="nav-column-label">{group.label === 'Learn' ? 'BROWSE SUBJECTS' : group.label === 'Explore' ? 'PICK A STARTING POINT' : 'PICK UP WHERE YOU LEFT OFF'}</span>{(group.label === 'Learn' ? subjects.slice(0,6).map(item => ({ title:item.title, href:subjectLink(item.id) })) : group.label === 'Explore' ? [{title:'Follow a TCP handshake',href:'#/playground/computer-networks/tcp'},{title:'Explore how DNS works',href:'#/playground/computer-networks/dns'},{title:'See concepts connect',href:'#/map'}] : [{title:'Open your study plans',href:'#/plans'},{title:'View your activity',href:'#/studio'},{title:'Review saved ideas',href:'#/bookmarks'}]).map(link => <a href={link.href} key={link.href} onClick={() => setOpen(null)}>{link.title}<Chevron direction="right"/></a>)}</div></div>
        <div className="nav-panel-footer"><span>{group.label === 'Learn' ? 'Understand the ideas behind the technology.' : group.label === 'Explore' ? 'A little hands-on learning goes a long way.' : 'Everything you need to keep learning.'}</span><a href={group.label === 'Learn' ? '#/subjects' : group.label === 'Explore' ? '#/playground' : '#/studio'} onClick={() => setOpen(null)}>{group.label === 'Learn' ? 'All courses' : group.label === 'Explore' ? 'All labs' : 'Your progress'} <Chevron direction="right"/></a></div>
      </div>}
    </div>)}
  </nav>
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setOpen(true) } }
    const route = () => { setOpen(false); setQuery('') }
    window.addEventListener('keydown', key); window.addEventListener('hashchange', route)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('hashchange', route) }
  }, [])
  useEffect(() => { if (open && !dialog.current?.open) { dialog.current?.showModal(); input.current?.focus() } else if (!open && dialog.current?.open) dialog.current.close() }, [open])
  const term = query.trim().toLowerCase()
  const courses = term ? subjects.filter(item => `${item.title} ${item.description}`.toLowerCase().includes(term)).slice(0, 6) : []
  const lessons = term ? search(query).slice(0, 8) : []
  const labs = term ? explorerTopics.filter(item => `${item.name} ${item.label}`.toLowerCase().includes(term)).slice(0, 5).flatMap(item => { const lesson = concepts.find(c => c.slug === item.slug); return lesson ? [{ item, lesson }] : [] }) : []
  const pages = term ? destinations.filter(item => `${item.title} ${item.description}`.toLowerCase().includes(term)) : []
  const hasResults = courses.length + lessons.length + labs.length + pages.length > 0
  const result = (href: string, title: string, detail: string, kind = 'lesson') => <a href={href} key={href + title} onClick={() => setOpen(false)}><span className="search-result-icon"><NavIcon kind={kind}/></span><span className="search-result-copy"><strong>{title}</strong><small>{detail}</small></span><Chevron direction="right"/></a>
  return <>
    <button className="global-search-trigger" aria-label="Search StackUnfold" aria-keyshortcuts="Meta+K Control+K" onClick={() => setOpen(true)}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.3 4.3"/></svg></button>
    <dialog className="global-search-dialog" ref={dialog} aria-labelledby="global-search-title" onClose={() => { setOpen(false); setQuery('') }} onClick={event => { if (event.target === event.currentTarget) setOpen(false) }}>
      <div className="global-search-shell">
        <div className="global-search-top"><div><span className="search-brand-dot"/> SEARCH STACKUNFOLD</div><button aria-label="Close search" onClick={() => setOpen(false)}><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></button></div>
        <h2 id="global-search-title" className="global-search-title">What would you like to learn?</h2>
        <label className="global-search-field"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.3 4.3"/></svg><input ref={input} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search courses, lessons and labs" aria-label="Search courses, lessons, labs and pages" /><kbd>ESC</kbd></label>
        <div className="global-search-content" aria-live="polite">{!term ? <><div className="search-discover-head"><p className="global-search-label">QUICK LINKS</p><span>Explore StackUnfold</span></div><div className="global-search-suggestions">
          <a href="#/subjects" onClick={() => setOpen(false)}><span className="search-tile-icon"><NavIcon kind="courses"/></span><span><strong>Courses</strong><small>Find your next subject</small></span><Chevron direction="right"/></a>
          <a href="#/playground" onClick={() => setOpen(false)}><span className="search-tile-icon"><NavIcon kind="labs"/></span><span><strong>Interactive labs</strong><small>Learn by doing</small></span><Chevron direction="right"/></a>
          <a href="#/map" onClick={() => setOpen(false)}><span className="search-tile-icon"><NavIcon kind="atlas"/></span><span><strong>The Atlas</strong><small>See how ideas connect</small></span><Chevron direction="right"/></a>
        </div><div className="search-topics"><span>POPULAR TOPICS</span>{['Networks', 'TCP', 'Arrays', 'DNS'].map(topic => <button key={topic} onClick={() => { setQuery(topic); input.current?.focus() }}>{topic}</button>)}</div></> : !hasResults ? <div className="global-search-empty"><span>⌁</span><strong>No matches for “{query}”</strong><p>Try another topic or a different keyword.</p></div> : <>
          {courses.length > 0 && <section><p className="global-search-label">COURSES <span>{courses.length}</span></p>{courses.map(course => result(subjectLink(course.id), course.title, course.description, 'courses'))}</section>}
          {lessons.length > 0 && <section><p className="global-search-label">LESSONS <span>{lessons.length}</span></p>{lessons.map(lesson => result(lessonLink(lesson), lesson.title, subjects.find(subject => subject.id === lesson.subjectId)?.title ?? 'Lesson'))}</section>}
          {labs.length > 0 && <section><p className="global-search-label">INTERACTIVE LABS <span>{labs.length}</span></p>{labs.map(({item, lesson}) => result(labLink(lesson), item.name, item.label, 'labs'))}</section>}
          {pages.length > 0 && <section><p className="global-search-label">EXPLORE <span>{pages.length}</span></p>{pages.map(page => result(page.href, page.title, page.description, iconFor(page.title)))}</section>}
        </>}</div>
        <div className="global-search-bottom"><span>Search across your learning</span><span><kbd>esc</kbd> to close</span></div>
      </div>
    </dialog>
  </>
}
