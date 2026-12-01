import MiniSearch from 'minisearch'
import manifest from './generated/curriculum.json'

export const { subjects, modules, concepts, relationships, components } = manifest
export type Concept = typeof concepts[number]
export const lessonLink = (concept: Concept, section?: string) =>
  `#/lesson/${concept.subjectId}/${concept.slug}${section ? '/' + section : ''}`
export const subjectLink = (id: string) => `#/subjects/${id}`
export const findConcept = (id: string) => concepts.find(concept => concept.id === id)
export const orderedConcepts = subjects.flatMap(subject => modules
  .filter(module => module.subjectId === subject.id)
  .flatMap(module => concepts.filter(concept => concept.subjectId === subject.id && concept.moduleId === module.id)))

const index = new MiniSearch<Concept>({ fields: ['title', 'summary', 'keywords'],
  extractField: (concept, field) => field === 'keywords' ? concept.keywords.join(' ') :
    concept[field as 'summary' | 'title'] })
index.addAll(concepts)
export function search(query: string) {
  return index.search(query.trim(), { prefix: true, fuzzy: 0.2, boost: { title: 2, keywords: 2 } })
    .flatMap(result => {
      const concept = findConcept(result.id)
      return concept ? [concept] : []
    })
}
