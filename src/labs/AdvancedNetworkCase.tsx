import { useState } from 'react'
import type { NetworkCase } from './networkCases'
import './advanced-network.css'

export function NetworkTextbook({model,labHref}:{model:NetworkCase;labHref:string}) {
  return <section className="chapter reading-chapter advanced-reading" id="worked-case">
    <div className="chapter-heading"><h2>{model.title}</h2></div>
    <div className="prose">
      <p>{model.setup}</p>
      <h3>How it works</h3><p>{model.mechanism}</p>
      <h3>Where the simple explanation breaks down</h3><p>{model.tradeoff}</p>
      <a href={labHref}>Inspect the worked case ↓</a>
    </div>
  </section>
}
export function NetworkDebrief({model}:{model:NetworkCase}) {
  return <section className="reader-review advanced-reading">
    <h2>Explain the outcome</h2>
    <p>{model.explain}</p>
    <details><summary>Read the standards and references</summary>
      <ul>{model.sources.map(([name,url])=><li key={url}><a href={url} target="_blank" rel="noreferrer">{name} ↗</a></li>)}</ul>
    </details>
  </section>
}

export default function AdvancedNetworkCase({model,onShareResult}:{model:NetworkCase;onShareResult?: (result: { action: string; result: string }) => void}) {
  const [variant,setVariant]=useState<0|1>(0)
  const [index,setIndex]=useState(0)
  const [compare,setCompare]=useState(false)
  const [condition,result,steps]=model.runs[variant]
  const [otherCondition,otherResult,otherSteps]=model.runs[variant===0?1:0]
  const [place,before,after,why]=steps[index]
  const other=otherSteps[index]
  return <section className="advanced-network" aria-label={model.title}>
    <div className="advanced-controls">
      <label>Run condition<select value={variant} onChange={event=>setVariant(event.target.value==='1'?1:0)}>
        {model.runs.map(([name],i)=><option value={i} key={name}>{name}</option>)}
      </select></label>
      <button onClick={()=>setCompare(!compare)} aria-pressed={compare}>{compare?'Hide comparison':'Compare conditions'}</button>
    </div>
    <nav className="advanced-controls advanced-steps" aria-label="Evidence checkpoints">
      {steps.map(([name],i)=><button key={name} onClick={()=>setIndex(i)} aria-current={index===i?'step':undefined}>{i+1}. {name}</button>)}
    </nav>
    <div aria-live="polite">
      <div className="advanced-heading"><h4>{place}</h4><p>{why}</p></div>
      <div className="advanced-evidence">
        <div><h4>Before</h4><p>{before}</p></div>
        <div><h4>After</h4><p>{after}</p></div>
      </div>
      {compare&&<div className="advanced-heading"><h4>{otherCondition} · {other[0]}</h4><p><b>Before</b> {other[1]}</p><p><b>After</b> {other[2]}</p><p>{other[3]}</p></div>}
    </div>
    <div className="advanced-controls">
      <button disabled={index===0} onClick={()=>setIndex(index-1)}>Previous checkpoint</button>
      <button className="primary" disabled={index===steps.length-1} onClick={()=>setIndex(index+1)}>Next checkpoint</button>
    </div>
    {index===steps.length-1&&<p><strong>{condition}</strong> · {result}</p>}
    {index===steps.length-1&&onShareResult&&<button onClick={() => onShareResult({ action: condition, result })}>Explore this result →</button>}
    {index===steps.length-1&&compare&&<p><strong>{otherCondition}</strong> · {otherResult}</p>}
  </section>
}
