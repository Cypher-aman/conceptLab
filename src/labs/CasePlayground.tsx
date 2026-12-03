import { useState } from 'react'
import type { LabCase } from './model'

/** The same stage can be inspected under either setting without losing the other run. */
export default function CasePlayground({ scenario }: { scenario: LabCase }) {
  const [setting, setSetting] = useState(scenario.initial)
  const [stage, setStage] = useState(0)
  const [compare, setCompare] = useState(false)
  const run = scenario.run(setting)
  const request = run.requests[0]
  const other = scenario.options.find(option => option.value !== setting)
  const alternative = other && scenario.run(other.value).requests[0]
  const phase = request.steps[stage]
  return <section className="case-bench" aria-label={scenario.title}>
    <header><small>Scenario playground</small><h2>{scenario.title}</h2></header>
    <fieldset className="switchboard">
      <legend>{scenario.setting}</legend>
      {scenario.options.map(option => <button key={option.value} aria-pressed={setting === option.value}
        onClick={() => setSetting(option.value)}>{option.label}</button>)}
    </fieldset>
    <div className="trace-board">
      <h3>Follow the delivery</h3>
      <ol className="trace-rail">{request.steps.map((step, index) =>
        <li key={step.label}><button onClick={() => setStage(index)} aria-pressed={index === stage}>
          <span aria-hidden="true">{index + 1}</span>{step.label}</button></li>)}</ol>
      <div key={setting + stage} className="trace-reading" role="status">
        <small>Step {stage + 1} of {request.steps.length}{scenario.timed && ' · ' + phase.ms + ' ms'}</small>
        <strong>{phase.label}</strong><p>{phase.detail}</p>
      </div>
      <div className="trace-controls">
        <button disabled={stage === 0} onClick={() => setStage(stage - 1)}>Previous step</button>
        <button className="primary" onClick={() => setStage(stage === request.steps.length - 1 ? 0 : stage + 1)}>
          {stage === request.steps.length - 1 ? 'Trace again' : 'Follow next step →'}</button>
      </div>
    </div>
    <div className="case-outcome"><small>Delivery result</small><p>{run.outcome}</p></div>
    {alternative && other && <><button aria-expanded={compare} onClick={() => setCompare(!compare)}>
      {compare ? 'Close comparison' : 'Compare both settings'}</button>
      {compare && <div className="case-compare">{scenario.options.map(option => {
        const step = (option.value === setting ? request : alternative).steps[stage]
        return <div key={option.value}><small>{option.label}</small><b>{step.label}</b><p>{step.detail}</p></div>
      })}</div>}</>}
  </section>
}
