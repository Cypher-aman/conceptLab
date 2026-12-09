import { useEffect, useMemo, useRef, useState } from 'react'
import { concepts, lessonLink, relationships, subjects, subjectLink } from '../curriculum'
import './learning-atlas.css'

const positions: Record<string, { x: number; y: number }> = {
  'computer-networks': { x: 300, y: 285 }, programming: { x: 745, y: 300 },
  'low-level-design': { x: 190, y: 70 }, 'high-level-design': { x: 500, y: 78 },
  'operating-systems': { x: 735, y: 100 }, databases: { x: 535, y: 475 },
}
const pointFor = (subjectId: string, index: number) => {
  const center = positions[subjectId]
  const angle = index * 2.39996 - 0.8
  const radius = 72 + Math.sqrt(index) * 22
  return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }
}
const lessonPoints = concepts.map(c => ({ ...c, ...pointFor(c.subjectId, concepts.filter(item => item.subjectId === c.subjectId).findIndex(item => item.id === c.id)) }))
const pointsById = new Map(lessonPoints.map(c => [c.id, c]))

export default function LearningAtlas() {
  const [selected, setSelected] = useState<string | null>(null)
  const [course, setCourse] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [camera, setCamera] = useState({ x: 0, y: 0, scale: 1 })
  const mapRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; y: number; cameraX: number; cameraY: number } | null>(null)
  const zoom = (factor: number, px = .5, py = .5) => setCamera(current => {
    const scale = Math.min(3.5, Math.max(1, current.scale * factor))
    const width = 900 / scale, height = 560 / scale
    const x = Math.max(0, Math.min(900 - width, current.x + px * (900 / current.scale - width)))
    const y = Math.max(0, Math.min(560 - height, current.y + py * (560 / current.scale - height)))
    return { x, y, scale }
  })
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const bounds = map.getBoundingClientRect()
      zoom(Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * .0015), (event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height)
    }
    map.addEventListener('wheel', onWheel, { passive: false })
    return () => map.removeEventListener('wheel', onWheel)
  }, [])
  const active = selected ? pointsById.get(selected) : undefined
  const activeCourse = subjects.find(s => s.id === (active?.subjectId ?? course))
  const matches = useMemo(() => query.trim() ? concepts.filter(c => `${c.title} ${c.summary} ${c.keywords.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6) : [], [query])
  const prerequisites = active ? relationships.filter(r => r.source === active.id && (r.type === 'builds_on' || r.type === 'requires')) : []
  const leadsTo = active ? relationships.filter(r => r.target === active.id && (r.type === 'builds_on' || r.type === 'requires')) : []
  const related = active ? relationships.filter(r => (r.source === active.id || r.target === active.id) && r.type !== 'builds_on' && r.type !== 'requires') : []
  const connected = new Set(active ? relationships.filter(r => r.source === active.id || r.target === active.id).flatMap(r => [r.source, r.target]) : [])
  const choose = (id: string) => { setSelected(id); setCourse(null); setQuery('') }
  const connectionList = (items: typeof relationships, kind: 'target' | 'source' | 'other') => items.map((r, i) => {
    const id = kind === 'other' ? (r.source === active?.id ? r.target : r.source) : r[kind]
    const target = pointsById.get(id)
    return target ? <button className="world-atlas-connection" key={`${id}-${i}`} onClick={() => choose(id)}><span className="world-atlas-connection-dot"/><span>{target.title}<small>{subjects.find(s => s.id === target.subjectId)?.title}</small></span><span aria-hidden="true">↗</span></button> : null
  })
  return <main className="world-atlas">
    <header className="world-atlas-heading"><div><div className="world-atlas-eyebrow">THE ATLAS <span>/</span> EXPLORE THE CONNECTIONS</div><h1>See how it all<br/><em>comes together.</em></h1></div><p>Computing is a web of ideas. Explore the lessons, follow their connections, and find out what to learn next.</p></header>
    <section className="world-atlas-shell" aria-label="Interactive learning atlas">
      <div className="world-atlas-toolbar"><div><span className="world-atlas-kicker">YOUR FIELD GUIDE</span><h2>A map of ideas <span>✳</span></h2><p>Choose a dot to explore an idea and the lessons around it.</p></div><div className="world-atlas-search"><label htmlFor="atlas-search">Find a lesson</label><div className="world-atlas-search-field"><span aria-hidden="true">⌕</span><input id="atlas-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search the map" autoComplete="off"/>{query && <button aria-label="Clear search" onClick={() => setQuery('')}>×</button>}</div>{query && <div className="world-atlas-results">{matches.length ? matches.map(c => <button key={c.id} onClick={() => choose(c.id)}>{c.title}<span>↗</span></button>) : <p>No lessons found.</p>}</div>}</div></div>
      <div className="world-atlas-layout"><div className="world-atlas-map-wrap"><div className="world-atlas-map-top"><span>THE LEARNING LANDSCAPE</span><span>{concepts.length} IDEAS TO EXPLORE</span></div><div className="world-atlas-map-scroll"><svg ref={mapRef} className="world-atlas-map" viewBox={`${camera.x} ${camera.y} ${900 / camera.scale} ${560 / camera.scale}`} onPointerDown={e => { if (e.target !== e.currentTarget && (e.target as Element).closest('[role="button"]')) return; drag.current = { x: e.clientX, y: e.clientY, cameraX: camera.x, cameraY: camera.y }; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={e => { if (!drag.current) return; const bounds = e.currentTarget.getBoundingClientRect(); const width = 900 / camera.scale, height = 560 / camera.scale; setCamera(current => ({ ...current, x: Math.max(0, Math.min(900 - width, drag.current!.cameraX - (e.clientX - drag.current!.x) / bounds.width * width)), y: Math.max(0, Math.min(560 - height, drag.current!.cameraY - (e.clientY - drag.current!.y) / bounds.height * height)) })) }} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} role="group" aria-label="Course and lesson connections">
        <defs><pattern id="atlas-dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.7" fill="#c9c3b8" opacity=".55"/></pattern></defs><rect width="900" height="560" fill="url(#atlas-dots)"/>
        {lessonPoints.map(p => <line key={'branch'+p.id} x1={positions[p.subjectId].x} y1={positions[p.subjectId].y} x2={p.x} y2={p.y} className={'world-atlas-branch ' + (active && p.id !== active.id && !connected.has(p.id) ? 'is-faded' : '')}/>)}
        {relationships.map((r, i) => {const a = pointsById.get(r.source), b = pointsById.get(r.target); if (!a || !b) return null; const focus = !!active && (r.source === active.id || r.target === active.id); return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={'world-atlas-link ' + (focus ? 'is-focused' : active ? 'is-faded' : '')}/>})}
        {subjects.map(s => {const p = positions[s.id], count = concepts.filter(c => c.subjectId === s.id).length, isActive = activeCourse?.id === s.id; return <g key={s.id} className={'world-atlas-hub ' + (isActive ? 'is-active' : '') + (!count ? ' is-upcoming' : '')} role="button" tabIndex={0} aria-label={`${s.title}, ${count ? count + ' lessons' : 'coming soon'}`} onClick={() => {setSelected(null);setCourse(s.id)}} onKeyDown={e => {if(e.key === 'Enter' || e.key === ' ') {e.preventDefault();setSelected(null);setCourse(s.id)}}}><circle cx={p.x} cy={p.y} r={count ? 32 : 22} className="world-atlas-hub-outer"/><circle cx={p.x} cy={p.y} r={count ? 24 : 16} className="world-atlas-hub-inner"/><text x={p.x} y={p.y + 4} textAnchor="middle" className="world-atlas-hub-number">{count ? String(count).padStart(2, '0') : '✳'}</text><text x={p.x} y={p.y + (count ? 51 : 42)} textAnchor="middle" className="world-atlas-hub-title">{s.title}</text><text x={p.x} y={p.y + (count ? 66 : 56)} textAnchor="middle" className="world-atlas-hub-caption">{count ? 'COURSE' : 'COMING SOON'}</text></g>})}
        {lessonPoints.map(p => <g key={p.id} role="button" tabIndex={0} aria-label={`Explore ${p.title}`} aria-pressed={active?.id === p.id} className={'world-atlas-node ' + (active?.id === p.id ? 'is-selected' : connected.has(p.id) ? 'is-connected' : active ? 'is-faded' : '')} onClick={() => choose(p.id)} onKeyDown={e => {if (e.key === 'Enter' || e.key === ' ') {e.preventDefault();choose(p.id)}}}><title>{p.title}</title><circle cx={p.x} cy={p.y} r="13" className="world-atlas-node-hit"/><circle cx={p.x} cy={p.y} r={active?.id === p.id ? 7 : 5} className="world-atlas-node-dot"/></g>)}
      </svg><div className="world-atlas-zoom" aria-label="Map zoom controls"><button onClick={() => zoom(1 / 1.35)} disabled={camera.scale <= 1} aria-label="Zoom out">−</button><button className="world-atlas-zoom-reset" onClick={() => setCamera({ x: 0, y: 0, scale: 1 })} aria-label="Reset map zoom">{Math.round(camera.scale * 100)}%</button><button onClick={() => zoom(1.35)} disabled={camera.scale >= 3.5} aria-label="Zoom in">+</button></div><div className="world-atlas-map-instruction">SCROLL TO ZOOM <span>·</span> DRAG TO EXPLORE</div></div><div className="world-atlas-map-footer"><span><i className="hub-key"/> Course</span><span><i className="node-key"/> Lesson</span><span><i className="line-key"/> Connected ideas</span><span className="world-atlas-map-hint">SELECT A NODE TO EXPLORE ↗</span></div></div>
      <aside className="world-atlas-detail" aria-live="polite">{active ? <><div className="world-atlas-detail-top"><span>SELECTED LESSON</span><button onClick={() => setSelected(null)} aria-label="Close lesson details">×</button></div><div className="world-atlas-detail-mark">✳</div><p className="world-atlas-detail-course">{activeCourse?.title}</p><h3>{active.title}</h3><p className="world-atlas-summary">{active.summary}</p><a className="world-atlas-open" href={lessonLink(active)}>Open lesson <span>↗</span></a><div className="world-atlas-detail-divider"/><div className="world-atlas-relations-heading"><span>ITS CONNECTIONS</span><span>{prerequisites.length + leadsTo.length + related.length}</span></div>{prerequisites.length > 0 && <div className="world-atlas-relation-group is-before"><div className="world-atlas-path-heading"><span className="world-atlas-path-marker">01</span><h4>Build the foundation <span>PREREQUISITES</span></h4></div>{connectionList(prerequisites, 'target')}</div>}{(prerequisites.length > 0 || leadsTo.length > 0 || related.length > 0) && <div className="world-atlas-path-current"><span>✳</span><div><small>YOU ARE HERE</small><strong>{active.title}</strong></div></div>}{leadsTo.length > 0 && <div className="world-atlas-relation-group is-after"><div className="world-atlas-path-heading"><span className="world-atlas-path-marker">02</span><h4>Keep exploring <span>NEXT IDEAS</span></h4></div>{connectionList(leadsTo, 'source')}</div>}{related.length > 0 && <div className="world-atlas-relation-group is-related"><div className="world-atlas-path-heading"><span className="world-atlas-path-marker">↗</span><h4>Related ideas</h4></div>{connectionList(related, 'other')}</div>}{!prerequisites.length && !leadsTo.length && !related.length && <p className="world-atlas-empty">Connections for this lesson are coming soon.</p>}</> : course && activeCourse ? <><div className="world-atlas-detail-top"><span>COURSE</span><button onClick={() => setCourse(null)} aria-label="Close course details">×</button></div><div className="world-atlas-detail-mark">✳</div><p className="world-atlas-detail-course">EXPLORE A SUBJECT</p><h3>{activeCourse.title}</h3><p className="world-atlas-summary">{activeCourse.description}</p><a className="world-atlas-open" href={subjectLink(activeCourse.id)}>Explore course <span>↗</span></a><div className="world-atlas-detail-divider"/><div className="world-atlas-relations-heading"><span>LESSONS ON THE MAP</span><span>{concepts.filter(c => c.subjectId === course).length}</span></div>{concepts.filter(c => c.subjectId === course).length ? <div className="world-atlas-course-list">{concepts.filter(c => c.subjectId === course).map(c => <button className="world-atlas-connection" key={c.id} onClick={() => choose(c.id)}><span className="world-atlas-connection-dot"/><span>{c.title}</span><span>↗</span></button>)}</div> : <p className="world-atlas-empty">This course is in development. Its ideas will appear here as lessons are published.</p>}</> : <><div className="world-atlas-detail-top"><span>YOUR FIELD NOTES</span><span>01 / EXPLORE</span></div><div className="world-atlas-welcome-art" aria-hidden="true"><span/><span/><span/><span/><b>✳</b></div><p className="world-atlas-detail-course">A LITTLE CURIOSITY GOES A LONG WAY</p><h3>Every idea has a connection.</h3><p className="world-atlas-summary">Pick a lesson dot to see what it builds on and where it can take you next.</p><div className="world-atlas-detail-divider"/><div className="world-atlas-tip"><span>↖</span><p><strong>Start anywhere.</strong><br/>The lines reveal themselves as you explore.</p></div></>}</aside></div>
    </section><div className="world-atlas-bottom"><span>CURIOUS WHERE TO BEGIN?</span><p>Follow a connection. Find your next idea.</p><a href="#/subjects">Explore all courses ↗</a></div>
  </main>
}
