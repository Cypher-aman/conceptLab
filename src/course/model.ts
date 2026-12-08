import { modules, orderedConcepts, subjects, type Concept } from '../curriculum'

const topics: Record<string, string> = {
  'computer-networks': 'Networks and systems',
  'operating-systems': 'Networks and systems',
  'low-level-design': 'Programming and design',
  'high-level-design': 'Programming and design',
  programming: 'Programming and design',
  databases: 'Data',
}

export function normalizeCourseQuery(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{Diacritic}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export const courses = subjects.map(subject => {
  const lessons = orderedConcepts.filter(lesson => lesson.subjectId === subject.id)
  const courseModules = modules.filter(module => module.subjectId === subject.id)
  const topic = topics[subject.id] ?? 'Other subjects'
  return {
    ...subject,
    topic,
    lessons,
    modules: courseModules.map(module => ({
      ...module,
      lessons: lessons.filter(lesson => lesson.moduleId === module.id),
    })).filter(module => module.lessons.length),
    searchable: normalizeCourseQuery([
      subject.title, subject.description, topic, ...courseModules.map(module => module.title),
      ...lessons.flatMap(lesson => [lesson.title, ...lesson.keywords]),
    ].join(' ')),
  }
})

export type Course = typeof courses[number]
export type CourseActivity = {
  last: string
  completed: ReadonlySet<string>
  reading: Readonly<Record<string, number>>
}

export const statusLabels = {
  unstarted: 'Not started',
  started: 'In progress',
  completed: 'Completed',
  upcoming: 'In development',
}

export function getCourseProgress(course: Course, activity: CourseActivity) {
  const total = course.lessons.length
  const count = course.lessons.filter(lesson => activity.completed.has(lesson.id)).length
  const started = count > 0 || course.lessons.some(lesson => activity.reading[lesson.id] > 0 || lesson.id === activity.last)
  const status = !total ? 'upcoming' : count === total ? 'completed' : started ? 'started' : 'unstarted'
  return { count, total, status } as const
}

export function getResumeLesson(course: Course, activity: CourseActivity): Concept | undefined {
  const outstanding = course.lessons.filter(lesson => !activity.completed.has(lesson.id))
  return outstanding.find(lesson => lesson.id === activity.last) ??
    outstanding.find(lesson => activity.reading[lesson.id] > 0) ??
    outstanding[0] ??
    course.lessons[0]
}
