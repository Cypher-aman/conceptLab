import { loadCurriculum } from './curriculum.ts'
const curriculum = loadCurriculum()
console.log(`Validated ${curriculum.concepts.length} published lessons across ${curriculum.subjects.length} subjects.`)
