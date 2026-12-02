import { byId, neighbors, topicHref } from './model'

export default function LessonConnections({ id }: { id: string }) {
  const topic = byId.get(id)
  if (!topic) return null

  const local = neighbors(id).filter((link) => link.other.subject === topic.subject)
  const foundation = local.find((link) => link.role === 'uses')
  const application = local.find((link) => link.role === 'serves')
  const links = [foundation, application].filter((link) => link !== undefined)
  if (!links.length && local.length) links.push(local[0])

  return (
    <details className="lesson-notes" id="connections">
      <summary>Where {topic.title} fits</summary>
      {links.map((link) => (
        <p key={link.other.id}>
          <strong>{topic.title} {link.label} <a href={topicHref(link.other.id)}>{link.other.title}</a></strong>
          <br />{link.why}
        </p>
      ))}
      <a className="atlas-link" href={topicHref(id)}>Open topic roadmap</a>
    </details>
  )
}
