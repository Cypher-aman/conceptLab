import { useState } from 'react'

const stages = [
  { name: 'Watch', example: '[2, 5] + [1, 8]', note: 'Watch the lab highlight 2 and 1 at the front of the two halves.' },
  { name: 'Predict', example: '2 or 1?', note: 'Predict which of the two values goes first.' },
  { name: 'Tinker', example: '1 → 2 vs 8', note: 'Step forward and rewind. When 1 moves into place, 8 becomes the right-hand candidate.' },
  { name: 'Review', example: '1 < 2', note: 'The smaller front value goes first. Use that rule to decide between 2 and 8.' },
]

export function LearningLoop() {
  const [active, setActive] = useState(0)
  return (
    <section id="how" className="home-feature loop-section" aria-labelledby="loop-heading">
      <div className="wrap feature-layout">
        <header className="feature-heading">
          <h2 id="loop-heading">The loop.</h2>
          <p className="sub">One decision in merge sort. Four ways to work through it. Then do it again on the next comparison.</p>
          <a className="feature-link" href="#lab">Open the merge-sort lab ↗</a>
        </header>
        <div className="orbit">
          <div className="orbit-track" aria-hidden="true"><i>↘</i><i>↙</i><i>↖</i><i>↗</i></div>
          <div className="orbit-core" aria-live="polite">
            <span className="orbit-equation">{stages[active].example}</span>
            <p>{stages[active].note}</p>
          </div>
          {stages.map(({ name }, index) => <button type="button" className="loop-stage" key={name}
            aria-pressed={active === index} onClick={() => setActive(index)}>{name}</button>)}
        </div>
      </div>
    </section>
  )
}
