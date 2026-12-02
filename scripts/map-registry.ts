import { readFileSync } from 'node:fs'
import { z } from 'zod'
import type {
  conceptSchema,
  subjectsSchema,
} from '../registry/schemas/index.ts'

const word = z.string().min(1)
const id = z.string().regex(/^[a-z][a-z0-9.-]*$/)
const topic = z.object({
  id,
  title: word,
  definition: word,
  lesson: id.optional(),
  section: id.optional(),
  system: word.optional(),
})
const edge = z.object({
  source: id,
  target: id,
  role: z.enum(['uses', 'serves', 'related']).default('related'),
  verb: word,
  reverse: word,
  why: word,
})
const partition = z.object({
  subject: id,
  topics: z.array(topic),
  edges: z.array(edge),
})
const step = z.object({ topic: id, title: word, text: word, mark: id })
const journey = z.object({
  id,
  title: word,
  description: word,
  kind: z.enum(['packet', 'reader']),
  steps: z.array(step).min(2),
})
export type Detail = z.infer<typeof topic> & { subject: string }
export type MapEdge = z.infer<typeof edge>
export type Journey = z.infer<typeof journey>
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'))

export function loadMap(
  paths: string[],
  subjects: z.infer<typeof subjectsSchema>,
  lessons: z.infer<typeof conceptSchema>[],
) {
  const topics: Detail[] = []
  const edges: MapEdge[] = []
  const ids = new Set(lessons.map((c) => c.id))
  for (const path of paths.filter((p) => !p.endsWith('/journeys.json'))) {
    const data = partition.parse(read(path))
    if (
      !subjects.some((s) => s.id === data.subject) ||
      !path.endsWith('/' + data.subject + '.json')
    )
      throw Error('Unknown map partition ' + path)
    for (const item of data.topics) {
      if (ids.has(item.id)) throw Error('Duplicate map topic ' + item.id)
      if (Boolean(item.lesson) !== Boolean(item.section)) throw Error('Incomplete reading link ' + item.id)
      if (item.lesson &&
        !lessons
          .find((c) => c.id === item.lesson)
          ?.sections.some((s) => s.id === item.section)
      )
        throw Error('Invalid map reading link ' + item.id)
      ids.add(item.id)
      topics.push({ ...item, subject: data.subject })
    }
    edges.push(...data.edges)
  }
  const pairs = new Set<string>()
  for (const item of edges) {
    const pair = [item.source, item.target].sort().join('|')
    if (
      !ids.has(item.source) ||
      !ids.has(item.target) ||
      item.source === item.target ||
      pairs.has(pair)
    )
      throw Error('Invalid map connection ' + pair)
    pairs.add(pair)
  }
  const journeys = z.array(journey).parse(read('registry/map/journeys.json'))
  if (new Set(journeys.map((j) => j.id)).size !== journeys.length)
    throw Error('Duplicate map journey')
  const marks = {
    packet: [
      'letter',
      'segment',
      'packet',
      'first-frame',
      'router',
      'next-frame', 'unframe', 'unpacket', 'read-letter',
    ],
    reader: ['transport', 'partial', 'reader', 'prefix', 'complete', 'array'],
  }
  for (const j of journeys)
    j.steps.forEach((s, i) => {
      if (!ids.has(s.topic) || !marks[j.kind].includes(s.mark))
        throw Error('Unknown journey stop ' + j.id + '/' + s.topic)
      if (i > 0 && !pairs.has([j.steps[i - 1].topic, s.topic].sort().join('|')))
        throw Error('Unconnected journey stops in ' + j.id)
    })
  return { topics, edges, journeys }
}
