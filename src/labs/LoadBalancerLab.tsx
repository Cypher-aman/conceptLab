import { useMemo, useState } from 'react'
import { latencySummary, runLoadBalancer, type Incident, type Policy, type Target } from './loadBalancer'
import NetworkTopology from './NetworkTopology'
import type { TraceActor } from './TracePlayer'
import './advanced-network.css'

const targets:Target[]=['A','B','C']
const actors:TraceActor[]=[{name:'Browser',kind:'client'},{name:'Load balancer',kind:'router'},
  ...targets.map(name=>({name:'Server '+name,kind:'server' as const}))]
const links=[[0,1],[1,2],[1,3],[1,4]] as const
const policyNames:Record<Policy,string>={'round-robin':'Round robin','least-outstanding':'Least outstanding requests'}
const incidents:Record<Incident,string>={none:'Healthy pool',slow:'A slows down but stays healthy',unhealthy:'A fails health checks',drain:'Drain A for a deployment','all-down':'All targets fail health checks'}

export default function LoadBalancerLab() {
  const [policy,setPolicy] = useState<Policy>('round-robin')
  const [incident,setIncident] = useState<Incident>('none')
  const [rate,setRate] = useState(65)
  const [cost,setCost] = useState(420)
  const [position,setPosition] = useState(6)
  const scenario = useMemo(()=>runLoadBalancer(policy,incident,rate,cost),[policy,incident,rate,cost])
  const comparison = useMemo(()=>runLoadBalancer(policy==='round-robin'?'least-outstanding':'round-robin',incident,rate,cost),[policy,incident,rate,cost])
  const step=scenario[position]
  const other=comparison[position]
  return <section className="advanced-network balancer-lab" aria-label="Load balancing lab">
    <h3>Why did one server get stuck with the slow requests?</h3>
    <p>Replay the same 18 storefront requests against three private servers. Most fetch orders. Every sixth request, starting with request 1, generates a slower report.</p>
    <div className="advanced-controls">
      <label>Routing policy<select value={policy} onChange={e=>setPolicy(e.target.value as Policy)}>
        {Object.entries(policyNames).map(([value,name])=><option key={value} value={value}>{name}</option>)}
      </select></label>
      <label>Server condition<select value={incident} onChange={e=>setIncident(e.target.value as Incident)}>
        {Object.entries(incidents).map(([value,name])=><option key={value} value={value}>{name}</option>)}
      </select></label>
      <label>Time between arrivals · {rate} ms<input type="range" min="35" max="125" step="5" value={rate} onChange={e=>setRate(Number(e.target.value))}/></label>
      <label>Report processing · {cost} ms<input type="range" min="180" max="660" step="30" value={cost} onChange={e=>setCost(Number(e.target.value))}/></label>
    </div>
    <div className="advanced-heading" aria-live="polite">
      <p>Request {step.id} of {scenario.length} · arrives at {step.arrival} ms</p>
      <h4>GET {step.route} {step.target?'→ Server '+step.target:'→ HTTP 503'}</h4>
      <p>{step.reason}</p>
    </div>
    <NetworkTopology actors={actors} links={links} label="Load balancer topology" stepKey={step.id+'-'+step.target}
      current={{from:0,to:step.target?2+targets.indexOf(step.target):1,label:'Request '+step.id+' · '+step.route,stopped:!step.target}}/>
    <div className="balancer-targets">{targets.map(target=>{
      const queue=scenario.slice(0,position).filter(r=>r.target===target&&r.finish>step.arrival)
      const eligible=step.eligible.includes(target)
      return <section key={target} data-chosen={step.target===target}>
        <h4>Server {target}</h4><p>{eligible?'Accepting traffic':incident==='drain'?'Draining':'Excluded by health checks'}</p>
        <strong>{step.depth[target]} outstanding before routing</strong>
        <ul>{queue.map(r=><li key={r.id}>#{r.id} {r.route} · {r.start<=step.arrival?'running':'waiting'}</li>)}</ul>
        {step.target===target&&<p className="balancer-dispatch" key={step.id}>New request #{step.id} joins this server</p>}
      </section>
    })}</div>
    <div className="advanced-controls">
      <button disabled={position===0} onClick={()=>setPosition(position-1)}>Previous request</button>
      <button className="primary" disabled={position===scenario.length-1} onClick={()=>setPosition(position+1)}>Next request</button>
      <label>Inspect request<select value={position} onChange={e=>setPosition(Number(e.target.value))}>
        {scenario.map((row,i)=><option key={row.id} value={i}>#{row.id} · {row.route} · {row.arrival} ms</option>)}
      </select></label>
    </div>
    <h4>What each policy does with the same traffic</h4>
    <p className="advanced-scroll-note">Swipe the comparison table to see run p95, assignments, and rejected requests.</p>
    <div className="advanced-table" tabIndex={0} role="region" aria-label="Load balancing policy comparison">
      <table><thead><tr><th scope="col">Policy</th><th scope="col">This request</th><th scope="col">Queue wait</th><th scope="col">Response time</th><th scope="col">Run p95</th><th scope="col">Assignments A / B / C</th><th scope="col">Rejected</th></tr></thead>
        <tbody>{([{rule:policy,request:step,run:scenario},{rule:policy==='round-robin'?'least-outstanding':'round-robin',request:other,run:comparison}] as const).map(({rule,request,run})=>
          <tr key={rule}><th scope="row">{policyNames[rule]}</th><td>{request.target?'Server '+request.target:'503'}</td>
            <td>{request.target ? (request.start-request.arrival)+' ms' : '—'}</td><td>{request.finish-request.arrival} ms</td><td>{latencySummary(run).p95} ms</td>
            <td>{targets.map(target=>run.filter(row=>row.target===target).length).join(' / ')}</td><td>{run.filter(row=>!row.target).length}</td></tr>
        )}</tbody>
      </table>
    </div>
    <details><summary>How this simulation works</summary>
      <p>Each server has one worker and a FIFO queue. A normal order takes 90 ms. Outstanding includes both running and queued requests. The p95 is the nearest-rank 95th percentile for completed requests. With 18 requests, it equals the slowest one, so treat it as a comparison inside this run.</p>
      <p>The health scenario models A being ineligible from 400 ms until 850 ms, after probe thresholds have been met. Draining excludes A from 400 ms onward. Work sent before exclusion keeps its original schedule in both cases. A real process that crashes can lose in-flight work. In the all-unhealthy case, this lab returns 503 when no target is eligible. Balancer products can use different behavior. This lab does not retry requests.</p>
    </details>
  </section>
}
