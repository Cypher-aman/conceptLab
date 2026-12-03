import { useState } from 'react'
import { MemoryFrame, memoryFrames } from './MemoryTrace'
import { appliedTraces } from './appliedTraces'
import { tcpDataTrace, transportTraces } from './transportTraces'
import { accessTraces } from './accessTraces'
import { forwardingTraces, ipv4Links } from './forwardingTraces'
import Ipv4RouteTable from './Ipv4RouteTable'
import { traceLinks, type TraceLink } from './NetworkTopology'
import { localTraces } from './localTraces'
import type { TraceStart } from './explorerRoutes'
import TracePlayer, { type ProtocolLink, type TraceActor, type TraceEvent } from './TracePlayer'

const browser={name:'Browser',address:'192.0.2.10'}
const resolver={name:'DNS resolver',address:'192.0.2.53'}
const web={name:'Web server',address:'203.0.113.80'}
const event=(from:number,to:number,label:string,detail:string,fields?:string):TraceEvent => {
  const protocol=from===to ? 'Local event' : label.includes('DNS') || fields?.startsWith('QNAME') || fields?.includes(' IN A ') ? 'DNS'
    : fields?.startsWith('TCP') ? 'TCP' : 'HTTP'
  return {from,to,label,detail,fields,protocol,visibility:from===to?'No packet':'Visible in this example'}
}
const lookup=[
  event(0,1,'DNS query','The browser needs an address before it can open a connection.','QNAME shop.example.\nQTYPE A'),
  event(1,0,'DNS answer','The resolver returns the address to contact.','shop.example. 60 IN A 203.0.113.80'),
]
const handshake=(server:number)=>[
  event(0,server,'SYN','The client opens a connection and advertises its initial sequence number.','TCP 51514 → 80   SYN   Seq=100'),
  event(server,0,'SYN + ACK','The server acknowledges the SYN and provides its own initial sequence number.','TCP 80 → 51514   SYN, ACK   Seq=500 Ack=101'),
  event(0,server,'ACK','The client acknowledges the server’s SYN. Both peers can now exchange stream data.','TCP 51514 → 80   ACK   Seq=101 Ack=501'),
]
const request=(cached:boolean)=>[
  event(0,2,'HTTP request',cached?'The browser asks whether its cached version is still current.':'The browser asks for the shop page using an established TCP connection.',cached?'GET /shop HTTP/1.1\nHost: shop.example\nIf-None-Match: "shop-v1"':'GET /shop HTTP/1.1\nHost: shop.example'),
  event(2,0,cached?'304 Not Modified':'200 OK',cached?'The server confirms that the stored body can be reused.':'The response contains a body that the browser can render.',cached?'HTTP/1.1 304 Not Modified\nETag: "shop-v1"':'HTTP/1.1 200 OK\nContent-Type: text/html\nETag: "shop-v1"'),
]
const scenarios:Record<string,{
  actors:TraceActor[]; title:string; options:[string,string]; events:(alternate:boolean)=>TraceEvent[]
}> = {
  ...localTraces,
  ...appliedTraces,
  'array-memory':{actors:[{name:'Byte buffer'}],title:'Trace how two integers are stored',options:['Little-endian writes','Big-endian writes'],events:alternate=>memoryFrames(!alternate).map(frame=>frame.event)},
  ...accessTraces,
  ...forwardingTraces,
  ...transportTraces,
  http:{actors:[browser,resolver,web],title:'Follow a page request',options:['Cold visit','Cached DNS and page'],events:cached=>[
    ...(cached?[event(0,0,'Read cached DNS answer','The browser already has the address, so there is no DNS packet for this visit.','shop.example → 203.0.113.80')]:lookup),
    ...handshake(2),...request(cached),
  ]},
  dns:{actors:[browser,resolver,{name:'Authoritative server',address:'198.51.100.53'}],title:'Follow a DNS lookup',options:['Answer not cached','Warm resolver cache'],events:cached=>[
    lookup[0],
    ...(cached?[event(1,1,'Cache hit','The resolver has an unexpired answer and can respond immediately.','Remaining TTL: 20 seconds')]:[
      event(1,2,'Query the authority','The resolver already knows which server handles this domain and asks it for the address.','QNAME shop.example.\nQTYPE A'),
      event(2,1,'Authoritative answer','The source of the record provides a value and TTL.','shop.example. 60 IN A 203.0.113.80'),
    ]),
    cached?{...lookup[1],fields:'shop.example. 20 IN A 203.0.113.80'}:lookup[1],
  ]},
  tcp:{actors:[{name:'Client',address:'192.0.2.10'},web],title:'Follow a TCP connection through data delivery',options:['Normal delivery','First SYN gets lost'],events:loss=>[
    ...(loss?[{...event(0,0,'First SYN lost','No SYN-ACK comes back. The client waits and retries the opening SYN.','Seq=100 · first attempt'),stopped:true,phase:'Open the connection',protocol:'TCP',visibility:'No reply observed'}]:[]),
    ...handshake(1).map(entry=>({...entry,phase:'Open the connection'})),...tcpDataTrace(false),
  ]},
}
const networkLayouts:Record<string,ReadonlyArray<TraceLink>> = {
  ip:ipv4Links,
  'network-basics':[[0,2],[1,2],[2,3]],
  'local-delivery-lab':[[0,1],[1,2]],
  'route-learning':[[0,1],[0,2],[1,3],[2,3]],
}
const topologyActors:Record<string,TraceActor[]> = {
  'local-delivery-lab':forwardingTraces['local-delivery-lab'].actors.map((actor,i)=>i===1?{...actor,name:'Shared LAN',address:undefined}:actor),
}
const topologyByScenario=Object.fromEntries(Object.entries(scenarios).map(([slug,model])=>
  [slug,networkLayouts[slug]??traceLinks([...model.events(false),...model.events(true)])]))

export const hasProtocolTrace = (slug:string) => Object.hasOwn(scenarios,slug)

export default function ProtocolTrace({slug,protocols,start,basePath}:{slug:string;protocols?:ProtocolLink[];start?:TraceStart;basePath?:string}) {
  const extraLoss = slug==='tcp'
  const [selection,setSelection] = useState(()=>start?.scenario==='alternate'||(extraLoss&&start?.scenario==='segment-loss') ? start.scenario : 'standard')
  const scenario=scenarios[slug]
  const memory = slug==='array-memory'?memoryFrames(selection!=='alternate'):undefined
  const events = memory ? memory.map(frame=>frame.event) : selection==='segment-loss'
    ? [...handshake(1).map(entry=>({...entry,phase:'Open the connection'})),...tcpDataTrace(true)]
    : scenario.events(selection==='alternate')
  return <section className="protocol-trace">
    <TracePlayer scenario={selection} initialMessage={start?.message} basePath={basePath} protocols={protocols} actors={scenario.actors} events={events} title={scenario.title}
      networkLinks={topologyByScenario[slug]} networkActors={topologyActors[slug]}
      evidence={slug==='ip'?position=><Ipv4RouteTable withdrawn={selection==='alternate'} checked={position>=1}/>:undefined}
      renderFrame={memory ? position=><MemoryFrame frames={memory} position={position}/> : undefined}
      setup={<label>{slug==='ip'?'Entry router setup':'Scenario'} <select value={selection} onChange={e=>setSelection(e.target.value)}>
        {scenario.options.map((label,i)=><option key={label} value={i?'alternate':'standard'}>{label}</option>)}
        {extraLoss&&<option value="segment-loss">Middle data segment gets lost</option>}
      </select></label>}/>
    {!memory&&<p className="protocol-trace-note">Simulated trace. Select a record to inspect what happened and why.</p>}
  </section>
}
