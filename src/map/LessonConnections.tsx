import { LessonRoad } from './Roadmap'
import {
  byId,
  neighbors,
  topicHref,
  journeyHref,
  journeys,
  subjectName,
} from './model'

export default function LessonConnections({ id }: { id: string }) {
  const topic = byId.get(id)
  if (!topic) return null
  const next = neighbors(id)
  const local = next.filter((r) => r.other.subject === topic.subject)
  const bridge = next.find((r) => r.other.subject !== topic.subject)
  const related = bridge ? [...local.slice(0, 2), bridge] : local.slice(0, 3)
  const flow = journeys.find((j) => j.steps.some((s) => s.topic === id || byId.get(s.topic)?.lesson === id))
  return (
    <section className="lesson-connections" id="connections">
      <div className="connection-heading">
        <h2>How this connects</h2>
        <a href={topicHref(id)}>Open topic map ↗</a>
      </div>
      <LessonRoad id={id}/>
      {related.length > 0 ? (
        <>
          <b>{topic.title}</b>
          <ul>
            {related.map((r) => (
              <li key={r.other.id}>
                <span>{topic.title} {r.label} </span>
                <a href={topicHref(r.other.id)}>{r.other.title}</a>
                {r.other.subject !== topic.subject && (
                  <small>{subjectName(r.other.subject)}</small>
                )}
              <p>{r.why}</p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>This lesson has no mapped connections yet.</p>
      )}
      {flow && (
        <a className="flow-inline" href={journeyHref(flow.id)}>
          Follow the flow · {flow.title} →
        </a>
      )}
    </section>
  )
}
