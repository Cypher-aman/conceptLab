import { useState } from 'react'
import type { TraceStart } from './explorerRoutes'
import TracePlayer, { type ProtocolLink, type TraceActor } from './TracePlayer'
import { tlsTrace, type TlsCase } from './tlsTrace'

const actors: TraceActor[] = [
  {name:'Browser',address:'192.0.2.10',kind:'client'},
  {name:'shop.example',address:'203.0.113.80',kind:'server'},
]

export default function TlsLab({protocols,start,basePath}:{protocols?:ProtocolLink[];start?:TraceStart;basePath?:string}) {
  const [scenario,setScenario] = useState<TlsCase>(()=>start?.scenario==='hostname'||start?.scenario==='issuer'||start?.scenario==='expired' ? start.scenario : 'valid')
  const trace = tlsTrace(scenario)
  return <section className="protocol-trace tls-lab" aria-label="TLS connection lab">
    <TracePlayer scenario={scenario} initialMessage={start?.message} basePath={basePath} protocols={protocols} actors={actors} events={trace.events} title="TLS 1.3 connection"
      setup={<label>Scenario <select value={scenario} onChange={e=>setScenario(e.target.value as TlsCase)}>
        <option value="valid">Valid certificate</option>
        <option value="hostname">Wrong hostname</option>
        <option value="issuer">Unknown issuer</option>
        <option value="expired">Expired certificate</option>
      </select></label>}
      networkActors={[...actors,{name:'Network path',kind:'router'}]} networkLinks={[[0,2],[2,1]]}
      summary={{title:trace.outcome,detail:trace.summary}}/>
    <p className="protocol-trace-note">Simulated exchange. Encrypted rows show the endpoint’s decoded message. TLS records and TCP segments can have different boundaries.</p>
  </section>
}
