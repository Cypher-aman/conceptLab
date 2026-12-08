import { useState } from 'react'
import { subjectLink } from '../curriculum'
import { CourseProgress } from './CourseProgress'
import { CourseSyllabus } from './CourseSyllabus'
import { courses, getCourseProgress, normalizeCourseQuery, statusLabels, type Course, type CourseActivity } from './model'

type Grouping = 'none' | 'topic' | 'progress'
type Filter = 'all' | 'available' | 'started' | 'completed'
const listing = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

export function CoursePages({ subject, activeModule, activity }: {
  subject?: string
  activeModule?: string
  activity: CourseActivity
}) {
  const [query, setQuery] = useState('')
  const [grouping, setGrouping] = useState<Grouping>('none')
  const [filter, setFilter] = useState<Filter>('all')

  const selected = courses.find(course => course.id === subject)
  if (selected) return <CourseSyllabus key={selected.id} course={selected} activity={activity} activeModule={activeModule} />

  const words = normalizeCourseQuery(query).split(' ').filter(Boolean)
  const rows = courses.map(course => ({ course, progress: getCourseProgress(course, activity) }))
  const shown = rows.filter(({ course, progress }) => {
    const matchesFilter = filter === 'all' || (filter === 'available' ? progress.total > 0 : progress.status === filter)
    return matchesFilter && words.every(word => course.searchable.includes(word))
  })
  const featured = rows.find(({ course, progress }) =>
    progress.status === 'started' && course.lessons.some(lesson => lesson.id === activity.last)
  ) ?? rows.find(({ progress }) => progress.status === 'started')
    ?? rows.find(({ progress }) => progress.status === 'unstarted')
    ?? rows.find(({ progress }) => progress.total > 0)
  const groups = new Map<string, typeof shown>()
  for (const row of shown) {
    const name = grouping === 'none' ? '' : grouping === 'topic' ? row.course.topic : statusLabels[row.progress.status]
    const members = groups.get(name) ?? []
    members.push(row)
    groups.set(name, members)
  }

  return (
    <div className="course-catalog-page">
      <header className="course-page-heading">
        <h1>Courses.</h1>
        <p>Explore computer science through illustrated lessons and practical labs.</p>
      </header>
      {featured && !words.length && filter === 'all' && (
        <div className="course-resume course-catalog-resume">
          <div className="course-resume-copy">
            <p className="course-page-kicker">
              {featured.progress.status === 'started' ? 'Continue learning' : featured.progress.status === 'completed' ? 'Review a course' : 'Start here'}
            </p>
            <a href={subjectLink(featured.course.id)}>{featured.course.title}</a>
          </div>
          <CourseProgress count={featured.progress.count} total={featured.progress.total} />
          <a className="course-page-pill course-page-primary" href={subjectLink(featured.course.id)}>Open course <span aria-hidden="true">↗</span></a>
        </div>
      )}
      <section className="course-catalog" aria-labelledby="all-courses-heading">
        <div className="course-list-heading">
          <h2 id="all-courses-heading">All courses</h2>
          <p role="status">{shown.length === courses.length ? listing(shown.length, 'course') : `${shown.length} of ${listing(courses.length, 'course')}`}</p>
        </div>
        <div className="course-catalog-controls">
          <label>Search courses
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Course, topic, or lesson" />
          </label>
          <label>Group by
            <select value={grouping} onChange={event => setGrouping(event.target.value as Grouping)}>
              <option value="none">No grouping</option>
              <option value="topic">Topic</option>
              <option value="progress">Progress</option>
            </select>
          </label>
          <label>Show
            <select value={filter} onChange={event => setFilter(event.target.value as Filter)}>
              <option value="all">All courses</option>
              <option value="available">With published lessons</option>
              <option value="started">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </label>
        </div>
        {shown.length ? [...groups].map(([name, members]) => (
          <div className="course-catalog-group" key={name}>
            {name && <h3>{name}</h3>}
            <ul className="course-catalog-grid">
              {members.map(({ course, progress }) => (
                <li key={course.id}><CourseEntry course={course} progress={progress} /></li>
              ))}
            </ul>
          </div>
        )) : <div className="course-catalog-empty">
          <p>No courses match the current search and filter.</p>
          <button className="course-page-pill" type="button" onClick={() => { setQuery(''); setFilter('all') }}>Clear search and filter</button>
        </div>}
      </section>
    </div>
  )
}

function CourseEntry({ course, progress }: { course: Course; progress: ReturnType<typeof getCourseProgress> }) {
  return (
    <a href={subjectLink(course.id)} className="course-catalog-entry">
      <div className="course-entry-title">
        <strong>{course.title}</strong><span className="course-entry-arrow" aria-hidden="true">↗</span>
      </div>
      <p>{course.description}</p>
      <span className={`course-status${progress.status === 'completed' ? ' course-status-done' : ''}`}>
        {progress.status === 'started' || progress.status === 'completed' ? `${progress.count} / ${progress.total} complete`
          : progress.total ? listing(progress.total, 'lesson') : statusLabels.upcoming}
      </span>
    </a>
  )
}
