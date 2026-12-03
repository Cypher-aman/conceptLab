import { useState } from 'react'
import TracePlayer from './TracePlayer'
import { tlsTrace, type TlsCase } from './tlsTrace'

const actors = [{name:'Browser',address:'192.0.2.10',kind:'client' as const}, {name:'shop.example',address:'203.0.113.80',kind:'server' as const}]

export default function TlsLab() {
  const [scenario,setScenario] = useState<TlsCase>('valid')
  const trace = tlsTrace(scenario)
  return <section className="protocol-trace tls-lab" aria-label="TLS connection lab">
    
    <TracePlayer scenario={scenario} actors={actors} events={trace.events} title="TLS 1.3 connection"
      setup={<label>Certificate scenario <select value={scenario} onChange={e=>setScenario(e.target.value as TlsCase)}>
        <option value="valid">Valid certificate</option>
        <option value="hostname">Wrong hostname</option>
        <option value="issuer">Unknown issuer</option>
        <option value="expired">Expired certificate</option>
      </select></label>}
      transit={{name:'Route to the shop',detail:'Forwards packets between the endpoints'}}
      summary={{title:trace.outcome,detail:trace.summary}}/>
    <p><small>Teaching trace for a full TLS 1.3 handshake with server authentication. Labels inside encrypted records show the endpoint’s decoded view. One row is a teaching event. TCP data ACKs, packet sizes, session resumption, and optional handshake messages are omitted.</small></p>
    <p><a className="atlas-link" href="https://www.rfc-editor.org/rfc/rfc8446">TLS 1.3 specification ↗</a></p>
  </section>
}
