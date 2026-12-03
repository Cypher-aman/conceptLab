import { useState, type CSSProperties } from 'react'
import { diagnose, duration, type LabCase, type Run } from './model'
import './lab.css'

export default function LessonLab({ cases }: { cases: LabCase[] }) {
  const [index, setIndex] = useState(0)
  return <section className="lesson-lab" aria-label="Hands-on lesson lab">
    {cases.length > 1 && <label className="lab-scenario">Scenario <select value={index} onChange={event => setIndex(Number(event.target.value))}>
      {cases.map((item, i) => <option key={item.title} value={i}>{item.title}</option>)}
    </select></label>}
    <LabCaseView key={index} scenario={cases[index]} />
  </section>
}

function LabCaseView({ scenario }: { scenario: LabCase }) {
  const [setting, setSetting] = useState(scenario.initial)
  const [run, setRun] = useState<Run>()
  const [baseline, setBaseline] = useState<number>()
  const [count, setCount] = useState(0)
  const [selected, setSelected] = useState(0)
  const [tab, setTab] = useState<'Timing'|'Headers'|'Response'>('Timing')
  const [evidence, setEvidence] = useState('')
  const [cause, setCause] = useState('')
  const [feedback, setFeedback] = useState('')
  const [diagnosed, setDiagnosed] = useState(false)
  const request = run?.requests[selected]
  const total = Math.max(1, ...(run?.requests ?? []).map(item => (item.offset ?? 0) + duration(item)))

  function reload() {
    const result = scenario.run(setting)
    const elapsed = Math.max(...result.requests.map(item => (item.offset ?? 0) + duration(item)))
    if (!result.passed) setBaseline(elapsed)
    setRun(result)
    setCount(count + 1)
    setSelected(0)
    setEvidence('')
    setFeedback('')
  }

  function checkDiagnosis() {
    if (!run) return
    const error = diagnose(scenario, run, evidence, cause)
    if (error) setFeedback(error)
    else {
      setDiagnosed(true)
      setFeedback('Diagnosis supported by the trace. Change the setting, then rerun to verify the fix.')
    }
  }

  return <>
    <header className="lab-intro"><p>Hands-on lab</p><h2>{scenario.title}</h2><p>{scenario.task}</p></header>
    <div className="lab-toolbar">
      <button className="primary" onClick={reload}>{scenario.browser ? (run ? 'Reload page' : 'Load page') : (run ? 'Rerun' : 'Run scenario')}</button>
      <label>{scenario.setting} <select value={setting} onChange={event => setSetting(event.target.value)}>
        {scenario.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
    </div>
    {scenario.browser && (
      <div className="lab-browser">
        <div className="lab-address">https://shop.example</div>
        <div className="lab-page" key={count}>
          <strong>{run ? 'Shop · Order history' : 'Open the shop to record its requests'}</strong>
          {run && <span>Order #42</span>}
        </div>
      </div>
    )}
    <div className="lab-inspector">
      <div className="lab-inspector-title"><strong>Network trace</strong><span>Simulated{run && scenario.timed ? ' · '+total+' ms' : ''}</span></div>
      {!run ? <p className="lab-empty">Run the scenario to record a trace.</p> : <>
        <ul className="lab-requests" key={count} aria-label="Recorded requests">
          {run.requests.map((item,i) => {
            let start=item.offset ?? 0
            return <li key={item.name}><button className="lab-request" aria-pressed={selected===i} onClick={() => setSelected(i)}>
              <span><b>{item.name}</b> <small>{item.status}</small></span>
              <span className="lab-waterfall" aria-hidden="true">{item.steps.map((phase,j) => {
                const at=start
                start+=phase.ms
                return <i key={phase.label} style={{left:at/total*100+'%',width:phase.ms/total*100+'%', '--phase':j%5, animationDelay:at/total*700+'ms'} as CSSProperties} />
              })}</span>
              <span>{scenario.timed ? duration(item)+' ms' : item.steps.length+' steps'}</span>
            </button></li>
          })}
        </ul>
        {request && <div className="lab-detail">
          <div className="lab-tabs" aria-label="Request inspector">{(['Timing','Headers','Response'] as const).map(name =>
            <button key={name} aria-pressed={tab===name} onClick={() => setTab(name)}>{name}</button>)}
          </div>
          {tab==='Timing' ? <ul className="lab-phases">{request.steps.map(phase => {
            const key=request.name+'/'+phase.label
            return <li key={key}><button aria-pressed={evidence===key} onClick={() => setEvidence(key)}>
              <b>{phase.label}</b><span>{scenario.timed ? phase.ms+' ms' : ''}</span><small>{phase.detail}</small>
            </button></li>
          })}</ul> : <pre>{tab==='Headers' ? request.headers : request.response}</pre>}
        </div>}
      </>}
    </div>
    {run && <div className="lab-result">
      <p role="status"><strong>{diagnosed && run.passed ? 'Fix verified. ' : ''}</strong>{run.outcome}
        {scenario.timed && run.passed && baseline !== undefined && ' Before: '+baseline+' ms. After: '+total+' ms.'}</p>
      {!run.passed && <div className="lab-toolbar">
        <label>What caused the result? <select value={cause} onChange={event => setCause(event.target.value)}>
          <option value="">Choose a cause</option>
          {scenario.diagnoses.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select></label>
        <button disabled={!cause || !evidence} onClick={checkDiagnosis}>Check evidence</button>
      </div>}
      {feedback && <p role="status">{feedback}</p>}
    </div>}
  </>
}
