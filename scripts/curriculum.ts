import { loadMap } from './map-registry.ts'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  subjectsSchema, modulesSchema, conceptSchema, indexSchema,
  relationshipsSchema, componentsSchema,
} from '../registry/schemas/index.ts'

const json = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'))
function unique(ids: string[], label: string) {
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate ${label}`)
}
function files(directory: string, suffix: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? files(path, suffix) : path.endsWith(suffix) ? [path] : []
  }).sort()
}

export function loadCurriculum() {
  const subjects = subjectsSchema.parse(json('registry/subjects.json'))
  unique(subjects.map(subject => subject.id), 'subject')
  const components = componentsSchema.parse(json('registry/component-catalog.json'))
  unique(components.map(component => component.id), 'component')
  components.forEach(component => { if (!statSync(component.path).isFile()) throw new Error(component.path) })

  const modules = subjects.flatMap(subject => {
    const entries = modulesSchema.parse(json(subject.moduleIndex))
    unique(entries.map(module => module.id), `${subject.id} module`)
    if (entries.some(module => module.subjectId !== subject.id)) throw new Error(subject.moduleIndex)
    return entries.sort((a, b) => a.order - b.order)
  })
  const registered = modules.flatMap(module => indexSchema.parse(json(module.conceptIndex)).map(entry => {
    if (!entry.path.startsWith('registry/concepts/')) throw new Error(entry.path)
    const concept = conceptSchema.parse(json(entry.path))
    if (entry.id !== concept.id || entry.title !== concept.title ||
      JSON.stringify(entry.keywords) !== JSON.stringify(concept.keywords) ||
      concept.subjectId !== module.subjectId || concept.moduleId !== module.id) throw new Error(entry.path)
    return { entry, concept }
  }))
  unique(registered.map(({ entry }) => entry.path), 'concept registry path')
  const conceptFiles = files('registry/concepts', '.json')
  if (conceptFiles.some(path => !registered.some(({ entry }) => entry.path === path))) {
    throw new Error('Every concept must be included in a module index')
  }
  const concepts = registered.map(({ concept }) => concept).sort((a, b) => a.order - b.order)
  unique(concepts.map(concept => concept.id), 'concept')
  unique(concepts.map(concept => `${concept.subjectId}/${concept.slug}`), 'lesson route')
  const sectionPaths = concepts.flatMap(concept => {
    unique(concept.sections.map(section => section.id), `${concept.id} section`)
    for (const id of concept.visualizations) {
      if (!components.some(component => component.id === id)) throw new Error(`Unknown component ${id}`)
    }
    if (concept.teaching && !concept.sections.some(section => section.id === concept.teaching?.labSection)) {
      throw new Error(`Unknown experiment section in ${concept.id}`)
    }
    const directory = `content/${concept.subjectId}/${concept.slug}/`
    if (concept.contentPath !== directory) throw new Error(`Invalid content path for ${concept.id}`)
    return concept.sections.map(section => {
      if (!section.path.startsWith(directory) || !section.path.endsWith('.mdx') || !statSync(section.path).isFile()) {
        throw new Error(`Invalid section path ${section.path}`)
      }
      return section.path
    })
  })
  unique(sectionPaths, 'lesson section path')
  if (files('content', '.mdx').some(path => !sectionPaths.includes(path))) {
    throw new Error('Every MDX file must be registered as a lesson section')
  }
  const relationships = files('registry/relationships', '.json')
    .flatMap(path => relationshipsSchema.parse(json(path)))
  unique(relationships.map(edge => JSON.stringify([edge.source, edge.type, edge.target])), 'relationship')
  const ids = new Set(concepts.map(concept => concept.id))
  for (const edge of relationships) {
    if (!ids.has(edge.source) || !ids.has(edge.target) || edge.source === edge.target) {
      throw new Error(`Invalid relationship ${edge.source} → ${edge.target}`)
    }
  }
  const published = concepts.filter(concept => concept.status === 'published')
  const lessonRoutes = new Set(published.flatMap(concept => {
    const route = `#/lesson/${concept.subjectId}/${concept.slug}`
    return [route, ...concept.sections.map(section => `${route}/${section.id}`)]
  }))
  for (const concept of published) {
    for (const section of concept.sections) {
      const source = readFileSync(section.path, 'utf8')
      for (const [, route] of source.matchAll(/\]\((#\/lesson\/[^)\s]+)\)/g)) {
        if (!lessonRoutes.has(route)) throw new Error(`Broken lesson link ${route} in ${section.path}`)
      }
    }
  }
  const publishedIds = new Set(published.map(concept => concept.id))
  return {
    subjects, modules, concepts: published, components,
    map: loadMap(files('registry/map', '.json'), subjects, published),
    relationships: relationships.filter(edge => publishedIds.has(edge.source) && publishedIds.has(edge.target)),
  }
}
