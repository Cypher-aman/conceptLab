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
  Fragment,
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
  orderedConcepts,
  search,
  subjects,
  type Concept,
} from './curriculum'
import LessonCover from './LessonCover'
import { design } from './lessonDesign'
import GatewayLab from './labs/GatewayLab'
import DiagnosticBench from './labs/DiagnosticBench'
import { diagnosticModels } from './labs/diagnosticModels'
import { followUps, lessonExercise } from './labs/lessonExercises'
import { explorerTopics, labLink, type TraceStart } from './labs/explorerRoutes'
import type { ProtocolLink } from './labs/TracePlayer'
import TlsLab from './labs/TlsLab'
import ProtocolTrace, { hasProtocolTrace } from './labs/ProtocolTrace'
import OsiPlayground from './labs/OsiPlayground'
import AdvancedNetworkCase, { NetworkDebrief, NetworkTextbook } from './labs/AdvancedNetworkCase'
import { networkCases } from './labs/networkCases'
import LabSession, { LabIntro, type LabMode } from './labs/LabSession'
import { experimentBriefs, traceBriefs, workbenchBriefs } from './labs/labBriefs'
import Foundations from './network/Foundations'
import { ResolverClock } from './network/CourseExperiments'
import { foundationBenches, instrument } from './labs/workspaces'
import './style.css'
import './playground.css'
import './editorial.css'
import { Home } from './home/Home'
import { ReaderFinish, ReaderOpening, ReaderSidebar, type ReaderLink } from './lesson/ReaderChrome'
import { findLessonFilm, ReaderFilm } from './lesson/ReaderFilm'
import './lesson/reader.css'
import { ShareStudio, type ShareDraft } from './lesson/ShareStudio'
import { CoursePages } from './course/CoursePages'
import './course/courses.css'

const LoadBalancerLab = lazy(() => import('./labs/LoadBalancerLab'))
const PathMtuLab = lazy(() => import('./labs/TransportLimitsLab').then(module=>({default:module.PathMtuLab})))
const TcpWindowLab = lazy(() => import('./labs/TransportLimitsLab').then(module=>({default:module.TcpWindowLab})))
const DnsRolloutLab = lazy(() => import('./labs/BrowserProtocolLab').then(module=>({default:module.DnsRolloutLab})))
const HttpStreamsLab = lazy(() => import('./labs/BrowserProtocolLab').then(module=>({default:module.HttpStreamsLab})))
const MergeSortLab = lazy(() => import('./labs/MergeSortLab'))
const MapView = lazy(() => import('./KnowledgeMap'))
const mdx = import.meta.glob<{ default: ComponentType }>('../content/**/*.mdx')
const labModules = import.meta.glob<{ default: ComponentType }>([
  './*.tsx',
  '!./Plate.tsx',
  '!./LessonCover.tsx',
  '!./main.tsx',
  '!./home/**',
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
const brandName = 'StackUnfold'
const storagePrefix = 'stackunfold-'
const legacyStoragePrefix = 'conceptlab-'

function BrandLink({ className = '' }: { className?: string }) {
  return (
    <a className={`brand-lockup ${className}`} href="#/">
      <span className="brand-mark" aria-hidden="true" />
      <span>Stack<span className="brand-u">U</span>nfold</span>
    </a>
  )
}

function useStored<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem(storagePrefix + key) ??
          localStorage.getItem(legacyStoragePrefix + key) ?? 'null') ??
        initial
      )
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(storagePrefix + key, JSON.stringify(value))
      localStorage.removeItem(legacyStoragePrefix + key)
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
  const article = useRef<HTMLElement>(null)
  const [shareDraft, setShareDraft] = useState<ShareDraft>()
  const [selectedText, setSelectedText] = useState<(ShareDraft & { x: number; y: number })>()
  const [selectionStatus, setSelectionStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const copyFeedbackTimer = useRef<number | undefined>(undefined)
  useEffect(() => {
    const inspect = () => {
      const selection = window.getSelection()
      const text = selection?.toString().replace(/\s+/g, ' ').trim() ?? ''
      const start = selection?.anchorNode?.parentElement
      const end = selection?.focusNode?.parentElement
      const section = start?.closest('.reading-chapter')
      if (!text || !selection?.rangeCount || !section || section !== end?.closest('.reading-chapter') ||
          start?.closest('[data-loading-section]') || !article.current?.contains(section)) {
        setSelectedText(undefined)
        return
      }
      const rect = selection.getRangeAt(0).getBoundingClientRect()
      window.clearTimeout(copyFeedbackTimer.current)
      setSelectionStatus('idle')
      setSelectedText({ text, section: section.id, label: 'Selected text',
        x: Math.max(120, Math.min(window.innerWidth - 120, rect.left + rect.width / 2)),
        y: rect.top > 65 ? rect.top - 8 : rect.bottom + 48 })
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedText(undefined)
      else if (event.shiftKey || event.key === 'Shift') inspect()
    }
    const clearOnScroll = () => setSelectedText(undefined)
    window.addEventListener('scroll', clearOnScroll, { passive: true })
    document.addEventListener('mouseup', inspect)
    document.addEventListener('touchend', inspect)
    document.addEventListener('keyup', onKey)
    return () => {
      document.removeEventListener('mouseup', inspect)
      document.removeEventListener('touchend', inspect)
      document.removeEventListener('keyup', onKey)
      window.removeEventListener('scroll', clearOnScroll)
      window.clearTimeout(copyFeedbackTimer.current)
    }
  }, [])
  const target = anchor || 'opening'
  const slug = c.slug
  const bench = instrument(slug)
  const exercise = lessonExercise(slug)
  const advanced = networkCases[slug]
  const photoJourney = slug === 'network-layers'
  const networkJourney = hasNetworkJourney(slug)
  const lessonLabs = getLessonLabs(slug)
  const courseJourney = hasCourseJourney(slug)
  const topicGuide = isTopic(slug)
  const hasGuide = photoJourney || networkJourney || courseJourney || topicGuide
  const film = findLessonFilm(c.id)
  useEffect(() => {
    if (!anchor || !article.current) return
    const root = article.current
    const destination = document.getElementById(target)
    if (!destination) return
    destination.scrollIntoView({block:'start'})
    // Lazy text above the destination can change its position on a direct link.
    const pending = () => Array.from(root.querySelectorAll('[data-loading-section]')).some(
      marker => Boolean(marker.compareDocumentPosition(destination) & Node.DOCUMENT_POSITION_FOLLOWING),
    )
    if (!pending()) return
    const observer = new MutationObserver(() => {
      if (pending()) return
      observer.disconnect()
      destination.scrollIntoView({block:'start'})
    })
    observer.observe(root,{childList:true,subtree:true})
    const cancel = () => observer.disconnect()
    window.addEventListener('wheel',cancel,{passive:true})
    window.addEventListener('touchstart',cancel,{passive:true})
    return () => {
      cancel()
      window.removeEventListener('wheel',cancel)
      window.removeEventListener('touchstart',cancel)
    }
  }, [target, anchor])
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
      type="button"
      className="lesson-section-save"
      aria-label={label}
      aria-pressed={state.bookmarks.includes(key)}
      onClick={() => state.save(key)}
    >
      <span aria-hidden="true">{state.bookmarks.includes(key) ? '★' : '☆'}</span>
    </button>
  )
  const courseLessons = orderedConcepts.filter(lesson => lesson.subjectId === c.subjectId)
  const coursePosition = courseLessons.findIndex(lesson => lesson.id === c.id)
  const chapter = (section: Concept['sections'][number]) => {
    const View = sections[section.path]
    return {
      id: section.id,
      title: section.title,
      content: (
        <section className="chapter reading-chapter" id={section.id}>
          <div className="chapter-heading"><h2>{section.title}</h2><div className="lesson-section-actions">
            <button type="button" className="lesson-share-trigger lesson-section-share" aria-label={`Share ${section.title}`} title={`Share ${section.title}`} onClick={() => {
              const content = document.getElementById(section.id)?.querySelector('.prose')
              const first = content?.querySelector('p')
              const excerpt = (first?.textContent ?? section.summary ?? '').replace(/\s+/g, ' ').trim()
              setShareDraft({ text: excerpt, section: section.id, label: section.title })
            }}>↗</button>
            {saveButton(c.id + '/' + section.id, 'Save ' + section.title)}
          </div></div>
          <div className="prose"><Suspense fallback={<p data-loading-section role="status">Loading section…</p>}><View /></Suspense></div>
        </section>
      ),
    }
  }
  const guide = {
    id: 'visual-guide',
    title: 'Visual walkthrough',
    content: (
      <section id="visual-guide" className="guide-surface reader-visual">
        <div className="reader-moment"><span>Interactive</span><h2>Follow what happens</h2></div>
        {courseJourney && <CourseJourney slug={slug} />}
        {photoJourney && <PhotoJourney />}
        {networkJourney && <NetworkJourney slug={c.slug} />}
        {topicGuide && <VisualLesson topic={slug} />}
      </section>
    ),
  }
  const lab = {
    id: 'play',
    title: 'Hands-on lab',
    content: (
      <section id="play" className="reader-lab">
        <div className="reader-moment">
          <span>Practice</span><h2>Use the {bench.name.toLowerCase()}</h2>
          <a className="open-workspace" href={labLink(c)}>Open full lab ↗</a>
        </div>
        <div className="instrument-surface"><LessonInstrument lesson={c} /></div>
      </section>
    ),
  }
  const workedCase = advanced ? {
    id: 'worked-case',
    title: 'Worked case',
    content: <NetworkTextbook model={advanced} labHref={lessonLink(c, 'play')} />,
  } : undefined

  const [first, second, ...remaining] = c.sections
  const mergeSort = c.slug === 'merge-sort'
  const openingBlocks = film ? [
    { id: 'video', title: 'Video', content: <ReaderFilm film={film} /> },
    ...(hasGuide ? [guide] : []),
    lab,
    ...c.sections.map(chapter),
    ...(workedCase ? [workedCase] : []),
  ] : [
    ...(first ? [chapter(first)] : []),
    ...(hasGuide ? [guide] : []),
    ...(second && !mergeSort ? [chapter(second)] : []),
    ...(workedCase ? [workedCase] : []),
    lab,
    ...(second && mergeSort ? [chapter(second)] : []),
    ...remaining.map(chapter),
  ]
  const links: ReaderLink[] = [
    ...openingBlocks.map(({ id, title }) => ({ id, title })),
    ...(c.visualizations.length ? [{ id: 'technical', title: 'Technical experiment' }] : []),
    { id: 'recall', title: 'Review' },
  ]

  return (
    <article ref={article} className="lesson-reader">
      <ReaderOpening
        lesson={c}
        subject={subjectName(c) ?? 'Course'}
        summary={exercise?.[0] ?? design[c.id]?.outcome ?? c.summary}
        coursePosition={coursePosition + 1}
        courseTotal={courseLessons.length}
        lead={film ? { id: 'video', title: 'Watch the video' } : undefined}
        practice={hasGuide ? { id: 'visual-guide', title: 'Try the interactive' } : { id: 'play', title: 'Try the lab' }}
        saved={state.bookmarks.includes(c.id)}
        onSave={() => state.save(c.id)}
        onShare={() => setShareDraft({ text: c.summary, label: 'Lesson summary' })}
      />
      <div className="lesson-selection-slot">{selectedText && <div className="lesson-selection-share"
        style={{ left: selectedText.x, top: selectedText.y }} role="toolbar" aria-label="Selected text actions"
        onMouseDown={event => event.preventDefault()} onMouseUp={event => event.stopPropagation()}>
        <button type="button" className="lesson-copy-selection" aria-live="polite" onClick={async () => {
          window.clearTimeout(copyFeedbackTimer.current)
          try {
            await navigator.clipboard.writeText(selectedText.text)
            setSelectionStatus('copied')
          } catch {
            setSelectionStatus('error')
          }
          copyFeedbackTimer.current = window.setTimeout(() => setSelectionStatus('idle'), 2200)
        }}>{selectionStatus === 'copied' ? '✓ Copied' : selectionStatus === 'error' ? 'Copy failed' : 'Copy text'}</button>
        <button type="button" className="lesson-share-trigger" onClick={() => setShareDraft(selectedText)}>✦ Share highlight</button>
      </div>}</div>
      <div className="lesson-share-slot">{shareDraft && <ShareStudio lesson={c} subject={subjectName(c) ?? 'Course'} draft={shareDraft} onClose={() => setShareDraft(undefined)} />}</div>
      <div className="reader-layout">
        <ReaderSidebar lesson={c} links={links} anchor={anchor ?? links[0]?.id} progress={state.reading[c.id] ?? 0} />
        <div id="notes" className="reader-flow">
          {openingBlocks.map(({ id, content }) => <Fragment key={id}>{content}</Fragment>)}
          {advanced && <NetworkDebrief model={advanced} />}
          {exercise && <section className="reader-review"><h2>Try a second case</h2><p>{followUps[c.slug]}</p></section>}
          {lessonLabs && <details className="bench-help"><summary>Practice diagnosing a fault</summary><LessonLab cases={lessonLabs} /></details>}
          {c.visualizations.length > 0 && <details className="bench-help" id="technical" key={anchor === 'technical' ? 'open' : 'closed'} open={anchor === 'technical'}>
            <summary>Technical experiment</summary>{c.visualizations.map(id => <div key={id}><LabIntro brief={workbenchBriefs[c.slug] ?? traceBriefs[c.slug]} /><Lab id={id} /></div>)}
          </details>}
          <LessonConnections id={c.id} />
          <div id="recall"><Recall c={c} /></div>
        </div>
      </div>
      <ReaderFinish
        previous={coursePosition > 0 ? courseLessons[coursePosition - 1] : undefined}
        next={coursePosition >= 0 ? courseLessons[coursePosition + 1] : undefined}
        completed={state.completed.includes(c.id)}
        onFinish={() => state.finish(c.id)}
      />
    </article>
  )
}
function LessonInstrument({lesson:c,protocols,start}:{lesson:Concept;protocols?:ProtocolLink[];start?:TraceStart}) {
  const basePath=start ? labLink(c) : undefined
  const slug=c.slug
  const modes:LabMode[]=[]
  const advanced=networkCases[slug]
  const bench=instrument(slug)
  const trace=slug==='tls' ? <TlsLab protocols={protocols} start={start} basePath={basePath}/> :
    hasProtocolTrace(slug) && <ProtocolTrace slug={slug} protocols={protocols} start={start} basePath={basePath}/>
  if(trace) modes.push({id:'trace',title:slug==='array-memory'?'Code walkthrough':'Packet walkthrough',brief:traceBriefs[slug],panel:trace})
  const specialized = slug==='cloud-networking' ? <LoadBalancerLab/> :
    slug==='tcp-close' ? <TcpWindowLab/> : slug==='forwarding-and-mtu' ? <PathMtuLab/> :
    slug==='dns' ? <DnsRolloutLab/> : slug==='http' ? <HttpStreamsLab/> : slug==='merge-sort' ? <MergeSortLab/> : null
  if(specialized) modes.push({id:'experiment',title:'Change the inputs',brief:experimentBriefs[slug],
    panel:<Suspense fallback={<p data-loading-section role="status">Loading lab…</p>}>{specialized}</Suspense>})
  if(advanced&&slug!=='ip') modes.push({id:'case',title:'Compare conditions',
    brief:{title:advanced.title,setup:advanced.setup,goal:'Follow each checkpoint, then compare '+advanced.runs[0][0]+' with '+advanced.runs[1][0]+'.',
      finish:advanced.runs.map(run=>run[1]).join(' ')},
    panel:<AdvancedNetworkCase key={slug} model={advanced}/>})
  const workbench=slug==='array-memory' ? <Lab id="array-memory"/> :
    slug==='network-boundaries' ? <GatewayLab/> :
    slug==='network-layers' ? <OsiPlayground/> :
    slug==='troubleshooting' || slug==='http' ? <BrowserLab initialProblem={slug === 'http' ? 'cache' : 'server'} /> :
    foundationBenches[slug] ? <section className="case-bench"><h2>{bench.name}</h2><Foundations kind={foundationBenches[slug].kind}/></section> :
    slug==='dns' ? <section className="case-bench"><h2>When does a new address reach everyone?</h2><ResolverClock/></section> :
    usesPacketLab(slug) ? <PacketLab slug={slug}/> :
    diagnosticModels[slug] && !specialized ? <DiagnosticBench model={diagnosticModels[slug]}/> : null
  if(workbench) modes.push({id:'workbench',title:slug==='http'||slug==='troubleshooting'?'Network inspector':'Practice bench',
    brief:workbenchBriefs[slug],panel:workbench})
  if(!modes.length)return <p>{c.summary}</p>
  const initialId=start?.message||start?.scenario?'trace':
    ['cloud-networking','merge-sort'].includes(slug)?'experiment':slug==='troubleshooting'?'workbench':undefined
  return <LabSession key={slug+'|'+(start?.scenario??'')+'|'+(start?.message??'')} modes={modes} initialId={initialId}/>
}

function LabWorkspace({lesson,start}:{lesson:Concept;start:TraceStart}) {
  const exploration=lesson.slug==='tls'||hasProtocolTrace(lesson.slug)
  const protocols=exploration && lesson.subjectId==='computer-networks' ? explorerTopics.flatMap(({slug,name})=>{
    const entry=concepts.find(c=>c.subjectId==='computer-networks'&&c.slug===slug)
    return entry ? [{name,href:labLink(entry),active:lesson.slug===slug}] : []
  }) : undefined
  return <section className={'lab-workspace'+(exploration?' protocol-workspace':'')}>
    <nav className="workspace-nav" aria-label="Lab navigation">
      <a href="#/playground">← All labs</a>
      <a href={lessonLink(lesson)}>Read the lesson ↗</a>
    </nav>
    <header className="editorial-page-heading">
      <h1>{lesson.title}</h1>
      <p>{instrument(lesson.slug).action}</p>
    </header>
    <div className="instrument-surface"><LessonInstrument lesson={lesson} protocols={protocols} start={start}/></div>
  </section>
}

function Playground({ id }: { id?: string }) {
  const [query,setQuery] = useState('')
  const [subject,setSubject] = useState('')
  const legacy = concepts.find(c => c.visualizations.includes(id ?? ''))
  useEffect(() => {
    if (legacy) location.replace(lessonLink(legacy, 'technical'))
  }, [legacy])
  const matching = orderedConcepts.filter(c => (!subject || c.subjectId === subject) &&
    [c.title,c.summary,c.slug,instrument(c.slug).name].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <section className="directory">
    <h1>Hands-on playgrounds</h1>
    <p className="lead">Pick a lab, change the inputs, and inspect what happens.</p>
    <section className="explorer-directory"><h2>Trace explorer</h2><p>Open a lab to see the starting setup and follow the exchange.</p>
      <nav aria-label="Explore traces">{explorerTopics.map(topic=><a key={topic.slug}
        href={labLink({subjectId:topic.slug==='array-memory'?'programming':'computer-networks',slug:topic.slug})}>
        <b>{topic.name}</b><span>{(topic.slug==='cloud-networking'?experimentBriefs[topic.slug]:traceBriefs[topic.slug]).title} ↗</span></a>)}</nav>
    </section>
    <div className="directory-controls"><label>Find a playground<input type="search" value={query} placeholder="Try TCP, memory, or routing" onChange={e=>setQuery(e.target.value)}/></label>
      <label>Subject<select value={subject} onChange={e=>setSubject(e.target.value)}><option value="">All subjects</option>
        {subjects.filter(s=>concepts.some(c=>c.subjectId===s.id)).map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label></div>
    <p role="status">{matching.length} {matching.length === 1 ? 'playground' : 'playgrounds'}</p>
    <div className="directory-grid">{matching.map(c => {
      const bench = instrument(c.slug)
      return <a href={labLink(c)} key={c.id}><LessonCover slug={c.slug}/><div><small>{bench.name}</small><h2>{c.title}</h2><p>{bench.action}</p></div></a>
    })}</div>
    {!matching.length && <button onClick={()=>{setQuery('');setSubject('')}}>Clear filters</button>}
  </section>
}
const nav = [
  ['Home', ''],
  ['Courses', 'subjects'],
  ['Labs', 'playground'],
  ['Roadmap', 'map'],
  ['Revision', 'revision'],
  ['Saved', 'bookmarks'],
]
function App() {
  const [route, setRoute] = useState(location.hash || '#/')
  const [path,query] = route.split('?',2)
  const [, page, subject, slug, anchor] = path.split('/')
  const traceParams=new URLSearchParams(query)
  const [bookmarks, setBookmarks] = useStored<string[]>('bookmarks', [])
  const [completed, setCompleted] = useStored<string[]>('completed', [])
  const [reading, setReading] = useStored<Record<string, number>>('reading', {})
  const [last, setLast] = useStored('last-lesson', '')
  const [dark, setDark] = useStored('theme', false)
  const active = concepts.find(
    (c) => page === 'lesson' && c.subjectId === subject && c.slug === slug,
  )
  const openLab = page==='playground' && concepts.find(c=>c.subjectId===subject && c.slug===slug)
  useEffect(() => {
    const change = () => setRoute(location.hash || '#/')
    window.addEventListener('hashchange', change)
    change()
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#201713' : '#faf5ec')
  }, [dark])
  useEffect(() => {
    const courseTitle = page === 'subjects' ? subjects.find(item => item.id === subject)?.title : undefined
    document.title =
      (active?.title ?? (openLab ? openLab.title+' lab' : undefined) ?? courseTitle ?? nav.find((n) => n[1] === page)?.[0] ?? 'Studio') +
      ' · ' + brandName
    if (page === 'subjects' && slug) document.getElementById(slug)?.scrollIntoView({block:'start'})
    else if (!page && !path.startsWith('#/')) {
      document.getElementById(path.slice(1))?.scrollIntoView({ block: 'start' })
    } else if (!anchor) window.scrollTo(0, 0)
    if (active) setLast(active.id)
  }, [route, path, anchor, active, openLab, page, subject, slug, setLast])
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
    view = <Lesson key={active.id} c={active} anchor={anchor} state={state} record={record} />
  else if (!page) view = <Home last={last} />
  else if (page === 'subjects') view = <CoursePages subject={subject} activeModule={slug} activity={{ last, completed: new Set(completed), reading }} />
  else if (openLab) view = <LabWorkspace key={route} lesson={openLab} start={{scenario:traceParams.get('case')??undefined,message:traceParams.get('message')??undefined}}/>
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
      <div className={`app-header editorial-header${page ? '' : ' homepage-header'}`}>
        <header className="mast">
          <BrandLink className="wordmark" />
          {page ? <>
            <nav className="top-nav" aria-label="Main navigation">
              {nav.map(([name, key]) => <a key={key} href={'#/' + key}
                aria-current={page === key || (page === 'lesson' && key === 'subjects') ? 'page' : undefined}>{name}</a>)}
            </nav>
            <SearchBox />
          </> : <nav className="top-nav" aria-label="Homepage navigation">
            <a href="#lab">Lab</a><a href="#atlas">Atlas</a><a href="#/subjects">Courses</a>
            <a href="#play">Playground</a><a href="#plans">Pricing</a>
          </nav>}
          <button className="theme" aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark(!dark)}>
            {dark ? '☀' : '◐'}
          </button>
          {!page && <a className="homepage-start" href="#lab">Start free</a>}
        </header>
      </div>
      <main id="main" className={!page ? 'home-main' : active ? 'editorial-lesson-main' : page === 'subjects' ? 'editorial-course-main' : undefined} tabIndex={-1}>
        <Suspense fallback={<p role="status">Opening lesson…</p>}>
          {view}
        </Suspense>
      </main>
      <footer className="site-footer"><BrandLink /><nav aria-label="Footer">
        <a href="#/subjects">Courses</a>{!page && <a href="#/playground">Labs</a>}<a href="#/map">Roadmap</a><a href="#/revision">Revision</a>
      </nav></footer>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
