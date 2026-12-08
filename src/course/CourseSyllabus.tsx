import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { lessonLink, subjectLink } from '../curriculum'
import { labLink } from '../labs/explorerRoutes'
import { CourseProgress } from './CourseProgress'
import { getCourseProgress, getResumeLesson, type Course, type CourseActivity } from './model'

export function CourseSyllabus({
  course, activity, activeModule,
}: {
  course: Course
  activity: CourseActivity
  activeModule?: string
}) {
  const target = getResumeLesson(course, activity)
  const progress = getCourseProgress(course, activity)
  const root = useRef<HTMLDivElement>(null)
  const [initialModule] = useState(() => course.modules.find(module => module.id === activeModule)?.id ?? target?.moduleId)

  function openModule(id: string) {
    const details = document.getElementById(id)
    if (!(details instanceof HTMLDetailsElement) || !root.current?.contains(details)) return
    details.open = true
    return details
  }

  useLayoutEffect(() => {
    if (activeModule) openModule(activeModule)
  }, [activeModule])

  function revisitModule(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return
    if (id === activeModule) {
      event.preventDefault()
      openModule(id)?.scrollIntoView({ block: 'start' })
    }
  }

  const title = progress.status === 'completed' ? 'Course complete' : progress.status === 'started' ? 'Up next' : 'First lesson'
  const action = progress.status === 'completed' ? 'Review course' : progress.status === 'started' ? 'Continue' : 'Start course'

  return (
    <div className="course-syllabus-page" ref={root}>
      <nav className="course-breadcrumb" aria-label="Breadcrumb">
        <a href="#/subjects">← All courses</a><span aria-hidden="true">/</span><span aria-current="page">{course.title}</span>
      </nav>
      <header className="course-page-heading">
        <h1>{course.title}.</h1>
        <p>{course.description}</p>
      </header>
      {target ? <>
        <div className="course-resume course-syllabus-resume">
          <CourseProgress count={progress.count} total={progress.total} />
          <div className="course-resume-copy"><p className="course-page-kicker">{title}</p><p>{target.title}</p></div>
          <a className="course-page-pill course-page-primary" href={lessonLink(target)}>{action} <span aria-hidden="true">↗</span></a>
        </div>
        <section className="course-syllabus" aria-labelledby="course-syllabus-heading">
          <h2 id="course-syllabus-heading">Syllabus</h2>
          {course.modules.length > 1 && <details className="course-module-jump">
            <summary>Jump to a module</summary>
            <nav className="course-module-links" aria-label="Course modules">
              {course.modules.map(module => (
                <a key={module.id} href={subjectLink(course.id) + '/' + module.id}
                  aria-current={module.id === activeModule ? 'location' : undefined}
                  onClick={event => revisitModule(event, module.id)}>{module.title}</a>
              ))}
            </nav>
          </details>}
          {course.modules.map((module, index) => {
            const done = module.lessons.filter(lesson => activity.completed.has(lesson.id)).length
            return (
              <details id={module.id} key={module.id} open={module.id === initialModule}>
                <summary>
                  <span className="course-page-kicker" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <strong>{module.title}</strong>
                  <span className={done === module.lessons.length ? 'course-status course-status-done' : 'course-status'}>
                    {done} / {module.lessons.length} complete
                  </span>
                  <span className="course-module-indicator" aria-hidden="true" />
                </summary>
                <ul className="course-lesson-rows">
                  {module.lessons.map(lesson => {
                    const finished = activity.completed.has(lesson.id)
                    const upNext = !finished && lesson.id === target.id
                    return (
                      <li key={lesson.id} className="course-lesson-row">
                        <div>
                          <a className="course-lesson-title" href={lessonLink(lesson)}>{lesson.title}</a>
                          <p>{lesson.summary}</p>
                        </div>
                        <div className="course-lesson-actions">
                          {finished && <span className="course-status course-status-done">Complete</span>}
                          {upNext && <span className="course-status course-status-next">Up next</span>}
                          <a href={labLink(lesson)} aria-label={`Open lab for ${lesson.title}`}>Open lab ↗</a>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </details>
            )
          })}
        </section>
      </> : <p className="course-no-lessons">The first lesson in this course is still in development.</p>}
    </div>
  )
}
