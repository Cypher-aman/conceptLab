import { useState } from 'react'
import type { DiagnosticModel } from './diagnosticModels'
import './diagnostic.css'
import TracePlayer from './TracePlayer'

export default function DiagnosticBench({model}:{model:DiagnosticModel}) {
  const [inputs,setInputs] = useState(() => Object.fromEntries(model.controls.map(control => [control.key, control.options[0][1]])))
  const [attempts,setAttempts] = useState<ReturnType<DiagnosticModel['run']>[]>([])
  const [attempt,setAttempt] = useState(0)
  const [selected,setSelected] = useState(0)
  const result = attempts[attempt]
  const record = result?.rows[selected]

  function capture() {
    setAttempt(attempts.length)
    setAttempts([...attempts,model.run(inputs)])
    setSelected(0)
  }
  return <section className="diagnostic-bench" aria-label={model.tool}>
    <h2>{model.tool}</h2>
    <p>{model.problem}</p>
    <div className="diagnostic-controls">
      {model.controls.map(control => <label key={control.key}>{control.label}
        <select value={inputs[control.key]} onChange={e=>setInputs({...inputs,[control.key]:Number(e.target.value)})}>
          {control.options.map(([label,value])=><option key={value} value={value}>{label}</option>)}
        </select>
      </label>)}
      <button className="primary" onClick={capture}>{model.runLabel}</button>
    </div>
    <section className="diagnostic-console" aria-label="Evidence console">
      <div className="diagnostic-toolbar">
        <h3>Evidence console</h3>
        {attempts.length>1 && <label>Attempt <select value={attempt} onChange={e=>{setAttempt(Number(e.target.value));setSelected(0)}}>
          {attempts.map((run,i)=><option key={i} value={i}>#{i+1} · {run.outcome}</option>)}
        </select></label>}
      </div>
      {result && record ? <>
        <TracePlayer key={attempt} title="Decision replay"
          actors={result.rows.map((entry,i)=>({name:(i+1)+' · '+entry.tool}))}
          events={result.rows.map((entry,i)=>({
            from:Math.max(0,i-1),to:i,label:entry.tool,detail:entry.explanation,fields:entry.display,
          }))}
          onSelect={setSelected}/>
        <div className="diagnostic-table" tabIndex={0} aria-label="Captured records"><table>
          <thead><tr><th scope="col">Source</th><th scope="col">Observed value</th></tr></thead>
          <tbody>{result.rows.map((entry,i)=><tr key={i} data-selected={selected===i}>
            <th scope="row"><button aria-pressed={selected===i} onClick={()=>setSelected(i)}>{entry.tool}</button></th>
            <td><code>{entry.display}</code></td>
          </tr>)}</tbody>
        </table></div>
        <p className="diagnostic-explanation" role="status">{record.explanation}</p>
        <p className="diagnostic-outcome"><b>{result.outcome}</b></p>
      </> : <p className="diagnostic-empty">Run an attempt, then select a record to see how to read it.</p>}
    </section>
    <small>Simulated records. Changes apply on the next attempt.</small>
  </section>
}
