import { mkdirSync, writeFileSync } from 'node:fs'
import { loadCurriculum } from './curriculum.ts'
mkdirSync('src/generated', { recursive: true })
writeFileSync('src/generated/curriculum.json', JSON.stringify(loadCurriculum()))
