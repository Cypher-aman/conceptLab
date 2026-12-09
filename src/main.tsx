import PacketLab, { usesPacketLab } from './labs/PacketLab'
import BrowserLab from './labs/BrowserLab'
import LessonLab from './labs/LessonLab'
import { getLessonLabs } from './labs/network'
import CourseJourney, { hasCourseJourney } from './network/CourseJourney'
import NetworkJourney, { hasNetworkJourney } from './network/NetworkJourney'
import PhotoJourney from './stories/PhotoJourney'
import LessonConnections from './map/LessonConnections'
import { ChallengePage, ResultReflection, type AhaMoment } from './lesson/Engagement'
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
  subjects,
  type Concept,
} from './curriculum'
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
import { GlobalSearch, SiteNavigation } from './navigation/SiteNavigation'
import { ReaderFinish, ReaderOpening, ReaderSidebar, type ReaderLink } from './lesson/ReaderChrome'
import { findLessonFilm, ReaderFilm } from './lesson/ReaderFilm'
import './lesson/reader.css'
import { ShareStudio, type ShareDraft } from './lesson/ShareStudio'
import { CoursePages } from './course/CoursePages'
import { LearningStudio, dateKey, type Activity, type DailyAttempts } from './studio/LearningStudio'
import { SectionQuiz } from './studio/SectionQuiz'
import { QuizMaker, QuizPlayer } from './studio/QuizExperience'
import { StudyPlans } from './studio/Planner'
import { ProgressPage } from './studio/ProgressPage'
import type { ActivityDetails, NewActivity } from './studio/activity'
import './course/courses.css'
import './design-system.css'
import { LabDirectory, LabNavigation } from './labs/LabDirectory'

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
  ahaMoments: AhaMoment[]
  saveAha: (moment: AhaMoment) => void
  savedMaps: string[]
  saveMap: (id: string) => void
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
  const [guideResult, setGuideResult] = useState<ShareDraft>()
  const [labResult, setLabResult] = useState<ShareDraft>()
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
        x: Math.max(Math.min(190, window.innerWidth / 2), Math.min(window.innerWidth - Math.min(190, window.innerWidth / 2), rect.left + rect.width / 2)),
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
        {networkJourney && <NetworkJourney slug={c.slug} onShareResult={({ action, result }) => setGuideResult({ text: `${action} — ${result}`, label: 'Interactive result', badge: 'Lab result', section: 'visual-guide', url: lessonLink(c, 'visual-guide') })} />}
        {topicGuide && <VisualLesson topic={slug} />}
        {guideResult && <ResultReflection key={guideResult.text} lesson={c} draft={guideResult} onSave={state.saveAha} saved={state.ahaMoments.some(item => item.id === `${c.id}:result:${guideResult.text}`)} onShare={setShareDraft} />}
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
        <div className="instrument-surface"><LessonInstrument lesson={c} onShareResult={({ action, result, scenario, message }) => setLabResult({ text: `${action} — ${result}`, label: 'Lab result', badge: 'Lab result', section: 'play', url: scenario && message ? labLink(c) + '?' + new URLSearchParams({ case: scenario, message }) : lessonLink(c, 'play') })} /></div>
        {labResult && <ResultReflection key={labResult.text} lesson={c} draft={labResult} onSave={state.saveAha} saved={state.ahaMoments.some(item => item.id === `${c.id}:result:${labResult.text}`)} onShare={setShareDraft} />}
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
        <button type="button" onClick={() => state.saveAha({ id: `${c.id}:${selectedText.section}:${selectedText.text}`, lessonId: c.id, section: selectedText.section, text: selectedText.text, note: '' })}>{state.ahaMoments.some(item => item.id === `${c.id}:${selectedText.section}:${selectedText.text}`) ? '★ Saved' : '☆ Aha moment'}</button>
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
          <LessonConnections id={c.id} saved={state.savedMaps.includes(c.id)} onSave={() => state.saveMap(c.id)} onShare={setShareDraft} />
          <div id="recall"><QuizMaker lesson={c} /></div>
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
function LessonInstrument({lesson:c,protocols,start,onShareResult,hideOutcome}:{lesson:Concept;protocols?:ProtocolLink[];start?:TraceStart;hideOutcome?:boolean;onShareResult?: (result: { action: string; result: string; scenario?: string; message?: string }) => void}) {
  const basePath=labLink(c)
  const slug=c.slug
  const modes:LabMode[]=[]
  const advanced=networkCases[slug]
  const bench=instrument(slug)
  const trace=slug==='tls' ? <TlsLab protocols={protocols} start={start} basePath={basePath}/> :
    hasProtocolTrace(slug) && <ProtocolTrace slug={slug} protocols={protocols} start={start} basePath={basePath} onShareResult={onShareResult}/>
  if(trace) modes.push({id:'trace',title:slug==='array-memory'?'Code walkthrough':'Packet walkthrough',brief:traceBriefs[slug],panel:trace})
  const specialized = slug==='cloud-networking' ? <LoadBalancerLab/> :
    slug==='tcp-close' ? <TcpWindowLab/> : slug==='forwarding-and-mtu' ? <PathMtuLab/> :
    slug==='dns' ? <DnsRolloutLab/> : slug==='http' ? <HttpStreamsLab/> : slug==='merge-sort' ? <MergeSortLab initialArray={start?.array} initialFrame={start?.frame}/> : null
  if(specialized) modes.push({id:'experiment',title:'Change the inputs',brief:experimentBriefs[slug],
    panel:<Suspense fallback={<p data-loading-section role="status">Loading lab…</p>}>{specialized}</Suspense>})
  if(advanced&&slug!=='ip') modes.push({id:'case',title:'Compare conditions',
    brief:{title:advanced.title,setup:advanced.setup,goal:'Follow each checkpoint, then compare '+advanced.runs[0][0]+' with '+advanced.runs[1][0]+'.',
      finish:advanced.runs.map(run=>run[1]).join(' ')},
    panel:<AdvancedNetworkCase key={slug} model={advanced} onShareResult={onShareResult}/>})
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
  const initialId=start?.mode==='experiment'?'experiment':start?.message||start?.scenario?'trace':
    ['cloud-networking','merge-sort'].includes(slug)?'experiment':slug==='troubleshooting'?'workbench':undefined
  return <LabSession key={slug+'|'+(start?.scenario??'')+'|'+(start?.message??'')} modes={modes} initialId={initialId} hideOutcome={hideOutcome}/>
}

function LabWorkspace({lesson,start,challenge}:{lesson:Concept;start:TraceStart;challenge?:boolean}) {
  const [embedStatus, setEmbedStatus] = useState('')
  const embedUrl = new URL(`#/embed/${lesson.subjectId}/${lesson.slug}`, location.href).href
  const embedCode = `<iframe src="${embedUrl}" title="StackUnfold lab" width="100%" height="720" loading="lazy"></iframe>`
  const exploration=lesson.slug==='tls'||hasProtocolTrace(lesson.slug)
  const protocols=exploration && lesson.subjectId==='computer-networks' ? explorerTopics.flatMap(({slug,name})=>{
    const entry=concepts.find(c=>c.subjectId==='computer-networks'&&c.slug===slug)
    return entry ? [{name,href:labLink(entry),active:lesson.slug===slug}] : []
  }) : undefined
  return <div className="lab-page-layout"><LabNavigation current={lesson}/><section className={'lab-workspace'+(exploration?' protocol-workspace':'')}>
    <nav className="workspace-nav" aria-label="Lab navigation">
      <a href="#/playground">← All labs</a>
      <a href={lessonLink(lesson)}>Read the lesson ↗</a>
    </nav>
    <header className="editorial-page-heading">
      <p className="labs-kicker">{subjects.find(s => s.id === lesson.subjectId)?.title.toUpperCase()} / INTERACTIVE LAB</p>
      <h1>{lesson.title}</h1>
      <p>{instrument(lesson.slug).action}</p>
    </header>
    {challenge && <section className="lab-challenge-banner"><p className="studio-kicker">YOU’VE BEEN CHALLENGED</p><h2>Can you explain what happens?</h2><p>A friend chose the scenario below. Follow the trace, predict the outcome, and see what changes.</p><a href={lessonLink(lesson)}>Read the lesson ↗</a></section>}
    <div className="instrument-surface"><LessonInstrument lesson={lesson} protocols={protocols} start={start} hideOutcome={challenge}/></div>
    <details className="lab-embed"><summary>Embed this lab ↗</summary><p>Place this interactive lab on your website. The embed links back to StackUnfold.</p><textarea readOnly aria-label="Embed code" value={embedCode} rows={3} /><button onClick={async()=>{ try { await navigator.clipboard.writeText(embedCode); setEmbedStatus('✓ Embed code copied') } catch { setEmbedStatus('Copy the code above') } }}>{embedStatus || 'Copy embed code'}</button></details>
  </section></div>
}

const pageTitles: Record<string, string> = { subjects: 'Courses', playground: 'Labs', map: 'Roadmap', revision: 'Revision', bookmarks: 'Saved', studio: 'Progress', plans: 'Study plans' }
function App() {
  const [route, setRoute] = useState(location.hash || '#/')
  const [savedShare, setSavedShare] = useState<{ lesson: Concept; draft: ShareDraft }>()
  const [path,query] = route.split('?',2)
  const [, page, subject, slug, anchor] = path.split('/')
  const traceParams=new URLSearchParams(query)
  const [activityLog, setActivityLog] = useStored<Activity>('activity-log', {})
  const [dailyAttempts, setDailyAttempts] = useStored<DailyAttempts>('daily-fold', {})
  const [activityDetails, setActivityDetails] = useStored<ActivityDetails>('activity-details', {})
  const logActivity = (event: NewActivity) => { const now = new Date(); const day = dateKey(now); setActivityLog(log => ({ ...log, [day]: (log[day] ?? 0) + 1 })); setActivityDetails(log => ({ ...log, [day]: [{ ...event, id: `${now.getTime()}-${Math.random().toString(36).slice(2,8)}`, at: now.toISOString() }, ...(log[day] ?? [])] })) }
  const [bookmarks, setBookmarks] = useStored<string[]>('bookmarks', [])
  const [ahaMoments, setAhaMoments] = useStored<AhaMoment[]>('aha-moments', [])
  const [savedMaps, setSavedMaps] = useStored<string[]>('saved-connections', [])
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
      (active?.title ?? (openLab ? openLab.title+' lab' : undefined) ?? courseTitle ?? pageTitles[page] ?? 'Studio') +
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
    ahaMoments,
    saveAha: (moment: AhaMoment) => setAhaMoments(items => items.some(item => item.id === moment.id) ? items : [moment, ...items]),
    savedMaps,
    saveMap: (id: string) => setSavedMaps(items => toggle(items, id)),
    completed,
    reading,
    save: (key: string) => setBookmarks((b) => toggle(b, key)),
    finish: (id: string) => { if (!completed.includes(id)) { const lesson=findConcept(id); if (lesson) logActivity({ kind:'lesson', title:lesson.title, detail:'Completed a lesson', href:lessonLink(lesson) }) } setCompleted((v) => toggle(v, id)) },
  }
  let view: ReactNode
  if (active)
    view = <Lesson key={active.id} c={active} anchor={anchor} state={state} record={record} />
  else if (page === 'quiz') {
    const lesson = concepts.find(c => c.subjectId === subject && c.slug === slug)
    view = lesson ? (traceParams.has('data') ? <QuizPlayer key={route} lesson={lesson} raw={traceParams.get('data')} /> : <SectionQuiz key={route} lesson={lesson} section={anchor} answer={traceParams.get('answer') ?? ''} />) : <p>Quiz not found. <a href="#/subjects">Explore courses →</a></p>
  }
  else if (page === 'challenge') {
    const lesson = concepts.find(c => c.subjectId === subject && c.slug === slug)
    view = lesson ? <ChallengePage key={lesson.id} lesson={lesson} /> : <p>Challenge not found. <a href="#/subjects">Explore courses →</a></p>
  }
  else if (!page) view = <Home last={last} />
  else if (page === 'embed') {
    const lesson = concepts.find(c => c.subjectId === subject && c.slug === slug)
    view = lesson ? <section className="embedded-lab"><header><strong>{lesson.title}</strong><a href={labLink(lesson)} target="_blank" rel="noreferrer">Open in StackUnfold ↗</a></header><LessonInstrument lesson={lesson} /></section> : <p>Lab not found.</p>
  }
  else if (page === 'studio') view = <ProgressPage completed={completed} activity={activityLog} details={activityDetails} />
  else if (page === 'plans') view = <StudyPlans completed={completed} onToggle={state.finish} />
  else if (page === 'daily') view = <div className="daily-only"><LearningStudio completed={completed} activity={activityLog} daily={dailyAttempts} setDaily={setDailyAttempts} recordActivity={logActivity} /></div>
  else if (page === 'subjects') view = <CoursePages subject={subject} activeModule={slug} activity={{ last, completed: new Set(completed), reading }} />
  else if (openLab) view = <LabWorkspace key={route} lesson={openLab} challenge={traceParams.get('challenge') === '1'} start={{scenario:traceParams.get('case')??undefined,message:traceParams.get('message')??undefined,array:traceParams.get('array')??undefined,frame:traceParams.get('frame')??undefined,mode:traceParams.get('mode')??undefined}}/>
  else if (page === 'playground') view = <LabDirectory id={subject} />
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
        {!bookmarks.length && !ahaMoments.length && !savedMaps.length && (
          <p className="empty">
            Use ☆ Save beside a lesson or section to keep it here.{' '}
            <a href="#/subjects">Browse lessons →</a>
          </p>
        )}
        {savedShare && <ShareStudio lesson={savedShare.lesson} subject={subjectName(savedShare.lesson) ?? 'Course'} draft={savedShare.draft} onClose={() => setSavedShare(undefined)} />}
        {ahaMoments.length > 0 && <section><h2>Your moments</h2><p>Insights and experiment results, saved on this device.</p>{ahaMoments.map(moment => {
          const lesson = findConcept(moment.lessonId)
          return lesson && <article className="aha-saved" key={moment.id}><a href={moment.url ?? lessonLink(lesson, moment.section)}>{lesson.title} ↗</a><small>{moment.kind === 'result' ? 'Experiment result' : 'Aha moment'}</small><blockquote>“{moment.text}”</blockquote>
            <label>What clicked for you? <textarea value={moment.note} maxLength={500} placeholder="Add a note (optional)" onChange={event => setAhaMoments(items => items.map(item => item.id === moment.id ? { ...item, note: event.target.value } : item))} /></label>
            <button onClick={() => setSavedShare({ lesson, draft: { text: moment.note.trim() ? `${moment.text}\n\nWhat clicked for me: ${moment.note}` : moment.text, label: moment.kind === 'result' ? 'Experiment result' : 'Aha moment', badge: moment.kind === 'result' ? 'Lab result' : 'Aha moment', section: moment.section, url: moment.url ?? lessonLink(lesson, moment.section) } })}>Share moment ↗</button><button onClick={() => setAhaMoments(items => items.filter(item => item.id !== moment.id))}>Remove</button></article>
        })}</section>}
        {savedMaps.length > 0 && <section><h2>Concept maps</h2>{savedMaps.map(id => { const lesson = findConcept(id); return lesson && <div className="saved-row" key={id}><a href={lessonLink(lesson, 'connections')}>{lesson.title} · Connections ↗</a><button onClick={() => state.saveMap(id)}>Remove</button></div> })}</section>}
        {bookmarks.length > 0 && <h2>Lessons and sections</h2>}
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
  if (page === 'embed') return <main className="embedded-lab-main">{view}</main>
  if (page === 'quiz' && traceParams.has('data')) return <>{view}</>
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
          {page ? <SiteNavigation page={page} /> : <nav className="top-nav" aria-label="Homepage navigation">
            <a href="#lab">Lab</a><a href="#atlas">Atlas</a><a href="#/subjects">Courses</a>
            <a href="#play">Playground</a><a href="#plans">Pricing</a>
          </nav>}
          <GlobalSearch />
          <button className="theme" aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark(!dark)}>
            {dark ? '☀' : '◐'}
          </button>
          {!page && <a className="homepage-start" href="#lab">Start free</a>}
        </header>
      </div>
      <main id="main" className={!page ? 'home-main' : active ? 'editorial-lesson-main' : page === 'subjects' ? 'editorial-course-main' : page === 'playground' ? 'labs-page-main' : undefined} tabIndex={-1}>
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
