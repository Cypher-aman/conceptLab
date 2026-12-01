import { z } from 'zod'

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
const path = z.string().regex(/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*\/?$/)
const order = z.number().int().nonnegative()
export const subjectsSchema = z.array(z.object({
  id: slug, title: z.string(), description: z.string(), moduleIndex: path,
}))
export const modulesSchema = z.array(z.object({
  id: slug, subjectId: slug, title: z.string(), order, conceptIndex: path,
}))
export const indexSchema = z.array(z.object({
  id: z.string(), title: z.string(), keywords: z.array(z.string()), path,
}))
export const conceptSchema = z.object({
  id: z.string(), title: z.string(), subjectId: slug, moduleId: slug, slug,
  summary: z.string(), keywords: z.array(z.string()), order,
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  status: z.enum(['draft', 'published']), contentPath: path,
  sections: z.array(z.object({
    id: slug, title: z.string(), summary: z.string(), path, estimatedTokens: z.number().int().positive(),
  })).min(1),
  teaching: z.object({
    question: z.string().min(1), outcome: z.string().min(1),
    challenge: z.string().min(1), answer: z.string().min(1), labSection: slug,
  }).optional(),
  visualizations: z.array(slug), version: z.number().int().positive(),
})
export const relationshipsSchema = z.array(z.object({
  source: z.string(), target: z.string(), description: z.string(),
  type: z.enum(['requires', 'builds_on', 'related_to', 'contrasts_with', 'applied_in', 'part_of', 'extends']),
}))
export const componentsSchema = z.array(z.object({ id: slug, title: z.string(), path }))
