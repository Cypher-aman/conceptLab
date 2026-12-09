import { Compass } from './map/TopicCompass'
import LearningAtlas from './map/LearningAtlas'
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
  if (!mode) return <LearningAtlas/>
  if (tab === 'topic' && topic) return <Compass key={topic.id} topic={topic}/>
  if (tab === 'road') return <Roadmap id={item}/>
  return (
    <>
      <div className="page-kicker">Visual learning</div>
      <h1>
        Learning roadmap<span>.</span>
      </h1>
      <nav className="atlas-tabs" aria-label="Map views">
        <a href="#/map/road">Example journey</a>
        <a
          href="#/map"
          aria-current={tab === 'topic' ? 'page' : undefined}
        >
          Find a topic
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
      {tab === 'topic' ? (
          <p>
            Unknown topic.{' '}
            <a className="atlas-link" href="#/map">
              Return to topic directory →
            </a>
          </p>
      ) : tab === 'flow' ? (
        <GuidedFlow journey={flow} index={index} />
      ) : (
        <SubjectBridges />
      )}
    </>
  )
}
