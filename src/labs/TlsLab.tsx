import { useId, useState } from 'react'
import TracePlayer from './TracePlayer'
import { certificateEvidence, tlsTrace, type TlsCase } from './tlsTrace'
import './tls-bench.css'

type Fault = Exclude<TlsCase,'valid'>
const cases: {id:Fault; label:string}[] = [
  {id:'hostname',label:'Storefront A'},
  {id:'issuer',label:'Storefront B'},
  {id:'expired',label:'Storefront C'},
]
const checks = [
  {id:'hostname', name:'Certificate name', repair:'Serve a certificate for shop.example'},
  {id:'issuer', name:'Issuer', repair:'Use a chain the browser trusts'},
  {id:'expired', name:'Validity', repair:'Renew the expired certificate'},
] as const
const actors = [{name:'Browser',address:'192.0.2.10',kind:'client' as const}, {name:'shop.example',address:'203.0.113.80',kind:'server' as const}]

function Visit({name,scenario,visitNumber}:{name:string;scenario:TlsCase;visitNumber?:number}) {
  const trace=tlsTrace(scenario)
  const evidence=certificateEvidence(scenario)
  const succeeded=trace.events.some(e=>e.label==='HTTP response')
  return <article className="tls-visit">
    <header><h3>{name}</h3>{visitNumber!==undefined&&<small>Visit {visitNumber}</small>}</header>
    <div className="tls-address"><span aria-hidden="true">↗</span><code>https://shop.example/orders</code></div>
    <div className="tls-visit-result" data-success={succeeded}>
      <span aria-hidden="true">{succeeded?'✓':'!'}</span>
      <div><strong>{succeeded?'Orders loaded':'Connection stopped'}</strong>
        <p>{succeeded?'HTTP 200 · Order history':'The browser stopped during TLS.'}</p></div>
    </div>
    <dl className="tls-evidence">
      <div><dt>TCP connection</dt><dd>Established on port 443</dd></div>
      <div><dt>Requested hostname</dt><dd><code>shop.example</code></dd></div>
      {checks.map(check=><div key={check.id}><dt>{check.name}</dt><dd><code>{evidence[check.id]}</code></dd></div>)}
      <div><dt>HTTP request</dt><dd>{succeeded?'Sent after validation':'No request sent'}</dd></div>
    </dl>
  </article>
}

export default function TlsLab() {
  const repairGroup=useId()
  const [fault,setFault] = useState<Fault>('hostname')
  const [repair,setRepair] = useState<Fault|null>(null)
  const [tested,setTested] = useState<Fault|null>(null)
  const [visit,setVisit] = useState(1)
  const fixed=tested===fault
  const scenario=fixed?'valid':fault
  const [traceOpen,setTraceOpen] = useState(false)
  const trace=tlsTrace(scenario)

  function changeCase(next:Fault) {
    setFault(next)
    setRepair(null)
    setTested(null)
    setVisit(1)
  }

  return <section className="tls-bench" aria-label="TLS troubleshooting lab">
    <header className="tls-bench-heading">
      <div><h2>Why won’t the orders page load?</h2><p>The two browsers requested the same address. Compare the evidence, then test one repair against the original failure.</p></div>
      <label>Incident <select value={fault} onChange={e=>changeCase(e.target.value as Fault)}>
        {cases.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
      </select></label>
    </header>

    <div className="tls-visits">
      <Visit name="Working visit" scenario="valid"/>
      <Visit name="Your test" scenario={scenario} visitNumber={visit}/>
    </div>

    <div className="tls-repair">
      <fieldset><legend>Choose a change to test</legend>
        {checks.map(item=><label key={item.id}>
          <input type="radio" name={repairGroup} checked={repair===item.id} onChange={()=>setRepair(item.id)}/>
          <span>{item.repair}</span>
        </label>)}
      </fieldset>
      <button className="primary" disabled={!repair} onClick={()=>{
        if(!repair)return
        setTested(repair)
        setVisit(previous=>previous+1)
      }}>Retry visit</button>
      {tested && <p role="status" className="tls-test-result" data-success={fixed}>
        {fixed ? 'The certificate now passes all three checks. The browser sends HTTP and gets a 200 response.'
          : trace.summary+' Compare the certificate fields with the working visit, then try another change.'}
      </p>}
    </div>

    <details className="tls-full-trace" onToggle={e=>setTraceOpen(e.currentTarget.open)}>
      <summary>Open the full connection trace</summary>
      {traceOpen && <TracePlayer scenario={scenario} actors={actors} events={trace.events} title="TLS 1.3 connection"
        transit={{name:'Route to the shop',detail:'Forwards packets between the endpoints'}}
        summary={{title:trace.outcome,detail:trace.summary}}/>}
    </details>
    <p className="tls-note">Simulated visits. Certificate evidence shows what the browser sees after decrypting the handshake.</p>
  </section>
}
