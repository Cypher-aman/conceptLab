import Roadmap from './map/Roadmap'
import { useState } from 'react'
import { subjects } from './curriculum'
import {
  byId,
  crossEdges,
  journeys,
  journeyHref,
  neighbors,
  readingHref,
  subjectName,
  topicHref,
  topics,
  type MapTopic,
  type Journey,
} from './map/model'
import SubjectDiagram from './map/SubjectDiagram'
import JourneyPicture from './map/JourneyPicture'
import './map/map.css'

function ReadingLink({ topic }: { topic: MapTopic }) {
  return (
    <a className="atlas-link" href={readingHref(topic)}>
      {topic.section ? 'See the worked example' : 'Read the lesson'} ↗
    </a>
  )
}
function TopicMap({ topic }: { topic: MapTopic }) {
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState('')
  const [cross, setCross] = useState(true)
  const found = topics.filter(
    (t) =>
      (!scope || t.subject === scope) &&
      (t.title + ' ' + t.id + ' ' + t.definition)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  )
  const all = neighbors(topic.id)
  const visible = all.filter((r) => cross || r.other.subject === topic.subject)
  return (
    <div className="atlas-grid">
      <aside className="atlas-index">
        <h2>Find a topic</h2>
        <label>
          Search the map
          <input
            type="search"
            placeholder="Try packet or byte…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          Subject
          <select value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="">Every subject</option>
            {subjects
              .filter((s) => topics.some((t) => t.subject === s.id))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
          </select>
        </label>
        <label className="mobile-picker">Choose a topic
          <select value={found.some(t => t.id === topic.id) ? topic.id : ''} onChange={e => { location.hash = topicHref(e.target.value) }} disabled={!found.length}>
            <option value="" disabled>{found.length ? 'Select a topic' : 'No matching topics'}</option>
            {found.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </label>
        <nav aria-label="Map topics">
          {found.map((t) => (
            <a
              href={topicHref(t.id)}
              key={t.id}
              aria-current={t.id === topic.id ? 'page' : undefined}
            >
              {t.title}
            </a>
          ))}
          {!found.length && (
            <p>No matching topics. Try “TCP” or choose another subject.</p>
          )}
        </nav>
      </aside>
      <section className="atlas-focus" aria-label="Selected topic">
        <small>{subjectName(topic.subject)}</small>
        <h2>{topic.title}</h2>
        <p>{topic.definition}</p>
        <ReadingLink topic={topic} />
        {['cn.tcp','cn.ip','cn.segment','cn.packet','cn.frame'].includes(topic.id) && <section className="nesting-example"><h3>What’s inside what?</h3><div className="nest-frame"><a href={topicHref('cn.frame')}>Ethernet frame · one local link ↗</a><div className="nest-packet"><a href={topicHref('cn.packet')}>IP packet · final computer ↗</a><div className="nest-segment"><a href={topicHref('cn.segment')}>TCP segment · connection and byte position ↗</a><span>H · application data</span></div></div></div><a className="atlas-link" href={journeyHref('one-letter')}>Follow this letter through a router →</a></section>}
        <div className="atlas-branch-header">
          <h3>Connected topics</h3>
          <label>
            <input
              type="checkbox"
              checked={cross}
              onChange={(e) => setCross(e.target.checked)}
            />{' '}
            Include other subjects
          </label>
        </div>
        <div className="root-node">{topic.title}</div>
        <ul className="branch-list">
          {visible.map((r) => (
            <li key={r.other.id}>
              <div className="branch-label">
                {r.label} <span aria-hidden="true">→</span>
              </div>
              <article>
                <a href={topicHref(r.other.id)}>{r.other.title} ↗</a>
                {r.other.subject !== topic.subject && (
                  <small>{subjectName(r.other.subject)}</small>
                )}
                <p>{r.why}</p>
              </article>
            </li>
          ))}
        </ul>
        {!visible.length && (
          <p>
            {all.length
              ? 'Enable other subjects to see this topic’s connections.'
              : 'This topic has no authored connections yet.'}
          </p>
        )}
      </section>
    </div>
  )
}
function GuidedFlow({ journey, index }: { journey: Journey; index: number }) {
  const step = journey.steps[index]
  const active = byId.get(step.topic)!
  return (
    <div className="atlas-grid">
      <aside className="atlas-index journey-index">
        <h2>Choose a flow</h2>
        {journeys.map((j) => (
          <a
            aria-current={j.id === journey.id ? 'page' : undefined}
            key={j.id}
            href={journeyHref(j.id)}
          >
            {j.title} →
          </a>
        ))}
        <p>Each stop shows what happens to the same example.</p>
      </aside>
      <section className="journey-main">
        <small>
          Guided flow · {index + 1} of {journey.steps.length}
        </small>
        <h2>{journey.title}</h2>
        <nav className="stop-line" aria-label="Journey stops">
          {journey.steps.map((s, i) => (
            <a
              href={journeyHref(journey.id, i)}
              key={i}
              aria-current={index === i ? 'step' : undefined}
              aria-label={'Step ' + (i + 1) + ': ' + s.title}
            >
              {i + 1}
            </a>
          ))}
        </nav>
        <JourneyPicture kind={journey.kind} mark={step.mark} />
        <div className="stop-note">
          <small>{subjectName(active.subject)}</small>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
          <a className="atlas-link" href={topicHref(active.id)}>
            Explore {active.title} ↗
          </a>
        </div>
        <div className="stop-controls">
          {index > 0 && (
            <a href={journeyHref(journey.id, index - 1)}>← Previous stop</a>
          )}
          {index + 1 < journey.steps.length ? (
            <a className="primary" href={journeyHref(journey.id, index + 1)}>
              Next stop →
            </a>
          ) : (
            <a className="primary" href={journeyHref(journey.id)}>
              Replay flow ↺
            </a>
          )}
        </div>
      </section>
    </div>
  )
}
function SubjectBridges() {
  const [filter, setFilter] = useState('')
  const bridges = crossEdges.filter(
    (e) =>
      !filter ||
      [byId.get(e.source)?.subject, byId.get(e.target)?.subject].includes(
        filter,
      ),
  )
  const relevant = subjects.filter((s) =>
    crossEdges.some((e) =>
      [byId.get(e.source)?.subject, byId.get(e.target)?.subject].includes(s.id),
    ),
  )
  return (
    <section className="bridge-view">
      <h2>Where subjects meet</h2>
      <p>Follow a concrete dependency from one course to another.</p>
      <SubjectDiagram filter={filter} select={setFilter} />
      <div className="bridge-filters">
        <button aria-pressed={!filter} onClick={() => setFilter('')}>
          All connections
        </button>
        {relevant.map((s) => (
          <button
            key={s.id}
            aria-pressed={filter === s.id}
            onClick={() => setFilter(s.id)}
          >
            {s.title}
          </button>
        ))}
      </div>
      {bridges.map((e) => {
        const from = byId.get(e.source)!,
          to = byId.get(e.target)!
        return (
          <article className="bridge" key={from.id + to.id}>
            <div className="bridge-diagram">
              <div>
                <small>{subjectName(from.subject)}</small>
                <a href={topicHref(from.id)}>{from.title}</a>
              </div>
              <span>{e.verb} →</span>
              <div>
                <small>{subjectName(to.subject)}</small>
                <a href={topicHref(to.id)}>{to.title}</a>
              </div>
            </div>
            <p>{e.why}</p>
          </article>
        )
      })}
      <a className="atlas-link" href={journeyHref('one-message')}>
        Trace the message reader example →
      </a>
    </section>
  )
}
export default function KnowledgeMap({
  mode,
  item,
  stop,
}: {
  mode?: string
  item?: string
  stop?: string
}) {
  const tab =
    !mode || mode === 'road' ? 'road' : mode === 'flow' ? 'flow' : mode === 'subjects' ? 'subjects' : 'topic'
  const topic = byId.get(item ?? 'cn.tcp')
  const flow = journeys.find((j) => j.id === item) ?? journeys[0]
  const index = Math.min(
    flow.steps.length - 1,
    Math.max(0, (Number.parseInt(stop ?? '1', 10) || 1) - 1),
  )
  return (
    <>
      <div className="page-kicker">Visual learning</div>
      <h1>
        Learning roadmap<span>.</span>
      </h1>
      <nav className="atlas-tabs" aria-label="Map views">
        <a href="#/map" aria-current={tab === 'road' ? 'page' : undefined}>Learning path</a>
        <a
          href={topicHref('cn.tcp')}
          aria-current={tab === 'topic' ? 'page' : undefined}
        >
          Explore a topic
        </a>
        <a
          href={journeyHref(journeys[0].id)}
          aria-current={tab === 'flow' ? 'page' : undefined}
        >
          Follow a flow
        </a>
        <a
          href="#/map/subjects"
          aria-current={tab === 'subjects' ? 'page' : undefined}
        >
          Across subjects
        </a>
      </nav>
      {tab === 'road' ? <Roadmap id={item}/> : tab === 'topic' ? (
        topic ? (
          <TopicMap topic={topic} />
        ) : (
          <p>
            Unknown topic.{' '}
            <a className="atlas-link" href="#/map">
              Return to TCP →
            </a>
          </p>
        )
      ) : tab === 'flow' ? (
        <GuidedFlow journey={flow} index={index} />
      ) : (
        <SubjectBridges />
      )}
    </>
  )
}
