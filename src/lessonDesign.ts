import { concepts } from './curriculum'
import type { z } from 'zod'
import type { conceptSchema } from '../registry/schemas'

type LessonDesign = NonNullable<z.infer<typeof conceptSchema>['teaching']>
export const design: Partial<Record<string, LessonDesign>> = Object.fromEntries(
  concepts.flatMap((concept) =>
    concept.teaching ? [[concept.id, concept.teaching]] : [],
  ),
)
