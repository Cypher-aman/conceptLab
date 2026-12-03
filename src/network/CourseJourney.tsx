import { useState } from 'react'
import { ResolverClock, RouteChoice } from './CourseExperiments'
import journeys from './course-journeys.json'
import './journey.css'

export function hasCourseJourney(slug: string): slug is keyof typeof journeys {
  return Object.hasOwn(journeys, slug)
}

export default function CourseJourney({ slug }: { slug: keyof typeof journeys }) {
  const [step, setStep] = useState(0)
  const [applied, setApplied] = useState(false)
  const scenes = journeys[slug]
  const scene = scenes[step]
  const last = step === scenes.length - 1

  function openStep(index: number) {
    setStep(index)
    setApplied(false)
  }

  function advance() {
    if (!applied) setApplied(true)
    else openStep(last ? 0 : step + 1)
  }

  return (
    <section className="visual-lesson network-journey" aria-label="Interactive walkthrough">
      <div className="micro-copy">
        <small>Walkthrough · {step + 1} of {scenes.length}</small>
        <h2>{scene.title}</h2>
        <p>{scene.setup}</p>
      </div>
      <div className="visual-stage course-stage">
        <ol className="course-observations">
          {scene.labels.map((label, i) => {
            const value = applied ? scene.after[i] : scene.before[i]
            const changed = applied && scene.before[i] !== value
            return (
              <li key={label} className={changed ? 'observation-changed' : undefined}>
                <small>{label}</small>
                <strong key={value}>{value}</strong>
                {changed && <span>Was {scene.before[i]}</span>}
              </li>
            )
          })}
        </ol>
      </div>
      <div className="micro-caption" role="status">
        {applied ? <><strong>What changed</strong><p>{scene.result}</p></> : <p>Run the step to compare what each part sees.</p>}
      </div>
      {applied && slug === 'forwarding-and-mtu' && step === 0 && (
        <details className="micro-index">
          <summary>Try a different destination</summary>
          <RouteChoice />
        </details>
      )}
      {applied && slug === 'dns' && step === 1 && (
        <details className="micro-index">
          <summary>Move the cache clock</summary>
          <ResolverClock />
        </details>
      )}
      <div className="micro-actions">
        <button className="primary" onClick={advance}>
          {!applied ? scene.action : last ? 'Start again' : 'Next step'}
        </button>
        {applied && <button onClick={() => setApplied(false)}>Restore before state</button>}
        {step > 0 && <button onClick={() => openStep(step - 1)}>Previous step</button>}
      </div>
    </section>
  )
}
