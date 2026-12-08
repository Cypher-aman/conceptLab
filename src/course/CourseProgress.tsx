export function CourseProgress({ count, total }: { count: number; total: number }) {
  return (
    <div className="course-reading-progress">
      <div><span>Course progress</span><strong>{count} of {total} complete</strong></div>
      <progress aria-label="Lessons completed" value={count} max={total} />
    </div>
  )
}
