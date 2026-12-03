import { useState } from 'react'
import './advanced-network.css'

const changeAt=20
export function dnsRollout(time:number,ttl:number,primed:boolean) {
  if(primed&&time<ttl)return {status:'NXDOMAIN',via:'Negative cache',remaining:ttl-time}
  return time<changeAt?{status:'NXDOMAIN',via:'Authoritative reply',remaining:ttl}:
    {status:'A 203.0.113.80',via:'Authoritative reply',remaining:120}
}

export function DnsRolloutLab() {
  const [time,setTime]=useState(30)
  const [ttl,setTtl]=useState(60)
  const warm=dnsRollout(time,ttl,true)
  const fresh=dnsRollout(time,ttl,false)
  return <section className="advanced-network" aria-label="DNS rollout timeline">
    <h3>Reproduce a DNS deployment that works for only one user</h3>
    <p>Resolver A cached NXDOMAIN at 0 s. At 20 s, the authoritative server publishes api.example. Resolver B is a fresh resolver. At each selected time, inspect a new pair of lookups from these starting conditions.</p>
    <div className="advanced-controls">
      <label>Lookup time · {time} s<input type="range" min="0" max="120" value={time} onChange={e=>setTime(Number(e.target.value))}/></label>
      <label>Original negative TTL · {ttl} s<input type="range" min="10" max="90" value={ttl} onChange={e=>setTtl(Number(e.target.value))}/></label>
      <button onClick={()=>setTime(changeAt)}>At record publication</button><button onClick={()=>setTime(ttl)}>At cache expiry</button>
    </div>
    <div className="advanced-table" tabIndex={0} role="region" aria-label="DNS answers by resolver">
      <table><thead><tr><th scope="col">Resolver</th><th scope="col">Where it looked</th><th scope="col">Answer</th><th scope="col">TTL</th></tr></thead>
        <tbody>{([['A · primed',warm],['B · fresh',fresh]] as const).map(([name,row])=>
          <tr key={name}><th scope="row">{name}</th><td>{row.via}</td><td>{row.status}</td><td>{row.remaining} s</td></tr>
        )}</tbody>
      </table>
    </div>
    <p>Move to 30 s with the 60 s TTL, then move to expiry. The authoritative record stays available after 20 s. Only A started with the old answer. Selecting a time does not create extra cache entries.</p>
  </section>
}

export function streamDelivery(lost:boolean,repairAt:number,cssAt:number,dependent:boolean) {
  const htmlAt=lost?repairAt:20
  const tcpCssAt=Math.max(cssAt,htmlAt)
  return {htmlAt,tcpCssAt,quicCssAt:cssAt,tcpPaintAt:dependent?Math.max(htmlAt,tcpCssAt):tcpCssAt,
    quicPaintAt:dependent?Math.max(htmlAt,cssAt):cssAt}
}

function TimelineBar({time,limit}:{time:number;limit:number}) {
  return <span className="protocol-timing-bar">
    <span aria-hidden="true" style={{inlineSize:(100*time/limit)+'%'}}/><b>{time} ms</b>
  </span>
}

export function HttpStreamsLab() {
  const [lost,setLost]=useState(true)
  const [repairAt,setRepairAt]=useState(250)
  const [dependent,setDependent]=useState(false)
  const result=streamDelivery(lost,repairAt,60,dependent)
  const limit=Math.max(60,result.htmlAt)*1.3
  return <section className="advanced-network" aria-label="HTTP stream loss comparison">
    <h3>See whether an HTML loss delays CSS</h3>
    <p>Both requests already started. Server data for HTML was due at 20 ms. A separate packet carrying CSS arrives at 60 ms. Change loss recovery and see when each response becomes available.</p>
    <div className="advanced-controls">
      <label>HTML packet<select value={lost?'lost':'arrives'} onChange={e=>setLost(e.target.value==='lost')}><option value="lost">Lost and recovered</option><option value="arrives">Arrives on time</option></select></label>
      <label>HTML repair time · {repairAt} ms<input type="range" min="80" max="400" step="10" disabled={!lost} value={repairAt} onChange={e=>setRepairAt(Number(e.target.value))}/></label>
      <label>Render dependency<select value={dependent?'both':'css'} onChange={e=>setDependent(e.target.value==='both')}><option value="css">Component is waiting only for CSS</option><option value="both">Component waits for HTML and CSS</option></select></label>
    </div>
    <div className="advanced-table" tabIndex={0} role="region" aria-label="Resource availability by protocol">
      <table><thead><tr><th scope="col">Available to browser</th><th scope="col">HTTP/2 · TCP</th><th scope="col">HTTP/3 · QUIC</th></tr></thead>
        <tbody>{([['HTML',result.htmlAt,result.htmlAt],['CSS',result.tcpCssAt,result.quicCssAt],['Component can render',result.tcpPaintAt,result.quicPaintAt]] as const).map(([name,tcp,quic])=>
          <tr key={name}><th scope="row">{name}</th><td><TimelineBar time={tcp} limit={limit}/></td><td><TimelineBar time={quic} limit={limit}/></td></tr>
        )}</tbody>
      </table>
    </div>
    <p>With loss enabled, TCP holds the later CSS bytes behind the missing HTML range. QUIC can deliver the separate CSS stream. If rendering still needs the HTML, earlier CSS alone will not move the render time. This model isolates ordering and dependency, with the arrival schedule held fixed.</p>
  </section>
}
