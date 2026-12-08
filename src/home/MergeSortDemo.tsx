import { useEffect, useState } from 'react'
import { traceMergeSort } from '../labs/mergeSort'
import { DemoWindow } from './DemoWindow'

const values = [5, 2, 8, 1, 9, 3, 7, 4]
type Comparison = { left: number; right: number; answer: number }
type Step = { values: number[]; start: number; end: number; moved: number; note: string; comparison?: Comparison }

function buildSteps(): Step[] {
  const { frames } = traceMergeSort(values)
  const current = [...values]
  const steps: Step[] = [{
    values: [...current], start: -1, end: -1, moved: -1,
    note: 'Eight unsorted values. Merge sort splits them in half again and again, then merges sorted halves back together.',
  }]
  for (const [index, frame] of frames.entries()) {
    if (!frame.moved.length) continue
    const start = Math.min(...frame.input.map(item => item.originalIndex))
    const end = start + frame.input.length - 1
    const preceding = frames[index - 1]
    const compared = preceding?.action === 'Compare the front items'
    for (const [itemIndex, item] of frame.moved.entries()) {
      const moved = start + frame.output.length - frame.moved.length + itemIndex
      current[moved] = item.value
      steps.push({
        values: [...current], start, end, moved,
        note: compared
          ? `Compare ${preceding.left[0].value} and ${preceding.right[0].value}. ${frame.detail}`
          : `One half is empty. Copy ${item.value} from the other half.`,
        comparison: compared ? { left: preceding.left[0].value, right: preceding.right[0].value, answer: item.value } : undefined,
      })
    }
  }
  steps[steps.length - 1].note += ' Sorted. Each merge compared only the fronts of the two halves.'
  return steps
}
const steps = buildSteps()
const last = steps.length - 1

export function MergeSortDemo() {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [predicting, setPredicting] = useState(false)
  const [note, setNote] = useState('')
  const [score, setScore] = useState({ correct: 0, attempts: 0 })
  const step = steps[index]
  const question = predicting ? steps[index + 1]?.comparison : undefined

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      setIndex(Math.min(last, index + 1))
      if (index + 1 >= last) setPlaying(false)
    }, 750)
    return () => window.clearTimeout(timer)
  }, [index, playing])

  function seek(next: number) {
    setPlaying(false)
    setIndex(next)
    setNote('')
  }
  function pick(value: number) {
    if (!question) return
    const correct = value === question.answer
    setScore(previous => ({ correct: previous.correct + Number(correct), attempts: previous.attempts + 1 }))
    if (correct) seek(index + 1)
    setNote(correct ? 'Correct. ' + steps[index + 1].note :
      `Not quite. Compare ${question.left} with ${question.right}. The smaller front value goes first.`)
  }

  return (
    <section id="lab" className="home-feature" aria-labelledby="lab-heading">
      <div className="wrap feature-layout">
        <header className="feature-heading"><p className="eyebrow">Interactive lab</p><h2 id="lab-heading">Merge&nbsp;sort,<br />live.</h2><p className="sub">Scrub through the sort one step at a time. Turn on Predict to call the next move.</p></header>
        <div className="feature-demo">
          <DemoWindow title="Lab · Merge sort" caption="runs in your browser">
            <div className={`bars ${index === last ? 'done' : ''}`} role="img" aria-label={`Current values: ${step.values.join(', ')}`}>
              {step.values.map((value, i) => <div key={i}
                className={i === step.moved ? 'pl' : i >= step.start && i <= step.end ? 'rg' : ''}
                style={{ height: (value * 10 + 7) + '%', animationDelay: i * 70 + 'ms' }}>{value}</div>)}
            </div>
            <p className="note" aria-live="polite">{note || step.note}</p>
            {question && <div className="ask on"><span>Which moves into place next?</span>{[question.left, question.right].map((value, i) =>
              <button className="btn" key={i} type="button" onClick={() => pick(value)}>{value}</button>)}</div>}
            <div className="film">
              {steps.map((item, i) => <i aria-hidden="true" key={i} className={i === index ? 'cur' : `${item.comparison ? 'q' : ''} ${i < index ? 'p' : ''}`} />)}
              <input aria-label="Time travel timeline" type="range" min="0" max={last} value={index} onChange={event => seek(Number(event.target.value))} />
            </div>
            <div className="ctl">
              <button className="btn o" type="button" disabled={index === 0} onClick={() => seek(index - 1)}>Back</button>
              <button className="btn o" type="button" disabled={index === last} onClick={() => {
                if (question) setNote('Pick which value moves next.')
                else seek(index + 1)
              }}>Next</button>
              <button className="btn o" type="button" disabled={predicting} onClick={() => {
                if (playing) setPlaying(false)
                else {
                  if (index === last) setIndex(0)
                  setNote('')
                  setPlaying(true)
                }
              }}>{playing ? 'Pause' : 'Play'}</button>
              <button className={`btn o ${predicting ? 'on' : ''}`} type="button" aria-pressed={predicting} onClick={() => {
                setPredicting(!predicting)
                seek(index)
              }}>Predict: {predicting ? 'on' : 'off'}</button>
              <span className="acc">Step {index} of {last}{score.attempts ? ` · ${score.correct}/${score.attempts} predicted` : ''}</span>
            </div>
          </DemoWindow>
        </div>
      </div>
    </section>
  )
}
