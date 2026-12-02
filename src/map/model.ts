import manifest from '../generated/curriculum.json'
import {
  concepts,
  relationships,
  subjects,
  lessonLink,
  findConcept,
} from '../curriculum'

export interface MapTopic {
  id: string
  title: string
  subject: string
  definition: string
  system?: string
  lesson?: string
  section?: string
}
export const topics: MapTopic[] = [
  ...concepts.map((c) => ({
    id: c.id,
    title: c.title,
    subject: c.subjectId,
    definition: c.summary,
    lesson: c.id,
  })),
  ...manifest.map.topics,
]
export const byId = new Map(topics.map((t) => [t.id, t]))
export const subjectName = (id: string) =>
  subjects.find((s) => s.id === id)?.title ?? id
const predicates: Record<string, [string, string]> = {
  builds_on: ['builds on', 'supports'],
  requires: ['requires', 'is required by'],
  related_to: ['relates to', 'relates to'],
  contrasts_with: ['contrasts with', 'contrasts with'],
  applied_in: ['is applied in', 'applies'],
  part_of: ['is part of', 'includes'],
  extends: ['extends', 'is extended by'],
}
export const edges = [
  ...manifest.map.edges,
  ...relationships.map((r) => ({
    source: r.source,
    target: r.target,
    role: r.type === 'builds_on' || r.type === 'requires' ? 'uses' : 'related',
    verb: predicates[r.type][0],
    reverse: predicates[r.type][1],
    why: r.description,
  })),
]
export const journeys = manifest.map.journeys
export type Journey = (typeof journeys)[number]
export function neighbors(id: string) {
  return edges
    .filter((e) => e.source === id || e.target === id)
    .map((e) => {
      const outgoing = e.source === id
      return {
        other: byId.get(outgoing ? e.target : e.source)!,
        role: outgoing || e.role === 'related' ? e.role : e.role === 'uses' ? 'serves' : 'uses',
        label: outgoing ? e.verb : e.reverse,
        why: e.why,
      }
    })
}
export const topicHref = (id: string) => '#/map/topic/' + id
export const journeyHref = (id: string, index = 0) =>
  '#/map/flow/' + id + '/' + (index + 1)
export const readingHref = (t: MapTopic) =>
  t.lesson ? lessonLink(findConcept(t.lesson)!, t.section) : undefined
export const crossEdges = edges.filter(
  (e) => byId.get(e.source)?.subject !== byId.get(e.target)?.subject,
)
