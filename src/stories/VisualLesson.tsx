import { useEffect, useState } from 'react'
import { guides, type Topic } from './lessons'
import { Picture } from './Pictures'
import './stories.css'

function Transfer({ topic }: { topic: Topic }) {
  const check = guides[topic].check
  const [pick, setPick] = useState<number | null>(null)
  return (
    <fieldset className="transfer">
      <legend>Try a new example</legend>
      <p>{check.question}</p>
      {topic === 'array-memory' && (
        <div
          className="transfer-strip"
          aria-label="Three groups, each with three byte spaces"
        >
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <strong>Score {i + 1}</strong>
              <div>
                <i />
                <i />
                <i />
              </div>
              <span>
                {i === 0
                  ? 'starts at 100'
                  : i === 1
                    ? ''
                    : pick === 1
                      ? 'starts at 106'
                      : 'starts at ?'}
              </span>
            </div>
          ))}
        </div>
      )}
      {topic === 'tcp' && (
        <div className="transfer-word">
          <span>PL · on its way</span>
          <b>AN · received</b>
        </div>
      )}
      {topic === 'ip' && (
        <div className="transfer-word">
          <span>Router A</span> → <b>Router B</b> → <span>Server</span>
        </div>
      )}
      <div className="choices">
        {check.options.map((option, i) => (
          <button
            key={option}
            aria-pressed={pick === i}
            onClick={() => setPick(i)}
          >
            {option}
          </button>
        ))}
      </div>
      <p role="status">{pick !== null && check.feedback[pick]}</p>
    </fieldset>
  )
}
export default function VisualLesson({ topic }: { topic: Topic }) {
  const { scenes } = guides[topic]
  const [frame, setFrame] = useState(0)
  const [mode, setMode] = useState<'learn' | 'recap'>('learn')
  const [playing, setPlaying] = useState(false)
  const [hint, setHint] = useState('')
  const [zoom, setZoom] = useState(false)
  const [pace, setPace] = useState(5)
  const step = Math.floor(frame / 2),
    on = frame % 2 === 1
  const scene = scenes[step],
    last = scenes.length * 2 - 1
  function jump(next: number) {
    setHint('')
    setPlaying(false)
    setFrame(next)
  }
  const choice =
    !on &&
    mode === 'learn' &&
    (topic === 'array-memory' && step === 0
      ? {
          target: 2,
          prompt: 'Tap the third scorecard.',
          hints: [
            'That is the first scorecard. Move two cards to the right.',
            'That is the second. Move one card to the right.',
            '',
            'That is the fourth. Move one card to the left.',
          ],
        }
      : topic === 'ip' && step === 3
        ? {
            target: 1,
            prompt: 'Tap the device that should receive the first local frame.',
            hints: [
              'The laptop sends it. Which device connects its local network to the next one?',
              '',
              'The server is the final destination. Which neighbor gets it there?',
            ],
          }
        : topic === 'tcp' && step === 4
          ? {
              target: 1,
              prompt: 'Tap the empty place that must be filled next.',
              hints: [
                'CA is already readable. Look just to its right.',
                '',
                'US is already waiting. Look for the gap before it.',
              ],
            }
          : null)
  function choose(index: number) {
    if (!choice) return
    if (index === choice.target) jump(frame + 1)
    else setHint(choice.hints[index])
  }
  function switchMode(next: 'learn' | 'recap') {
    jump(0)
    setMode(next)
  }
  useEffect(() => {
    if (!playing || frame === last) return
    const timer = window.setTimeout(() => {
      setFrame(frame + 1)
      if (frame + 1 === last) setPlaying(false)
    }, pace * 1000)
    return () => window.clearTimeout(timer)
  }, [frame, playing, pace, last])
  return (
    <section className="visual-lesson" aria-label="Guided visual lesson">
      <div className="lesson-modes">
        <button
          aria-pressed={mode === 'learn'}
          onClick={() => switchMode('learn')}
        >
          Learn in small steps
        </button>
        <button
          aria-pressed={mode === 'recap'}
          onClick={() => switchMode('recap')}
        >
          Whole journey
        </button>
      </div>
      <div className="micro-copy">
        <small>
          {mode === 'learn' ? 'Visual lesson' : 'Combined replay'} · {step + 1}{' '}
          of {scenes.length}
        </small>
        <h2>{scene.title}</h2>
      </div>
      <div className="picture-tools">
        {choice && <strong>{choice.prompt}</strong>}
        <button aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
          {zoom ? 'Fit picture' : 'Enlarge picture'}
        </button>
      </div>
      <div
        className={'visual-stage' + (zoom ? ' zoomed' : '')}
        tabIndex={zoom ? 0 : undefined}
        aria-label={
          zoom
            ? 'Enlarged illustration, scroll horizontally if needed'
            : undefined
        }
      >
        <Picture
          topic={topic}
          step={step}
          on={on}
          choose={choice ? choose : undefined}
        />
      </div>
      {hint && (
        <p className="picture-hint" role="status">
          {hint}
        </p>
      )}
      <div className="micro-caption" aria-live={playing ? 'off' : 'polite'}>
        <strong>{on ? 'What changed' : 'Look here'}</strong>
        <p>{on ? scene.after : scene.before}</p>
      </div>
      <div className="micro-actions">
        {mode === 'learn' ? (
          <>
            <button
              className="primary"
              onClick={() =>
                frame === last ? switchMode('recap') : jump(frame + 1)
              }
            >
              {!on
                ? scene.action
                : on && frame === last
                  ? 'Put it all together'
                  : 'Next · ' + scenes[step + 1].title}{' '}
              →
            </button>
            {on && (
              <button onClick={() => jump(frame - 1)}>See that again</button>
            )}
            {step > 0 && (
              <button onClick={() => jump((step - 1) * 2)}>
                Back one idea
              </button>
            )}
          </>
        ) : (
          <>
            <button
              className="primary"
              onClick={() => {
                if (frame === last) setFrame(0)
                setPlaying(!playing)
              }}
            >
              {playing
                ? 'Pause'
                : frame === last
                  ? 'Replay the journey'
                  : 'Play the journey'}
            </button>
            <button disabled={frame === 0} onClick={() => jump(frame - 1)}>
              Previous
            </button>
            <button disabled={frame === last} onClick={() => jump(frame + 1)}>
              Next
            </button>
            <label>
              Time per frame{' '}
              <select
                value={pace}
                onChange={(e) => setPace(Number(e.target.value))}
              >
                <option value={3}>3 seconds</option>
                <option value={5}>5 seconds</option>
                <option value={8}>8 seconds</option>
              </select>
            </label>
          </>
        )}
      </div>
      <details className="micro-index">
        <summary>Choose a small lesson</summary>
        <nav aria-label="Visual lesson scenes">
          {scenes.map((s, i) => (
            <button
              key={s.title}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => jump(i * 2)}
            >
              {i + 1}. {s.title}
            </button>
          ))}
        </nav>
      </details>
      {mode === 'recap' && <Transfer topic={topic} />}
    </section>
  )
}
