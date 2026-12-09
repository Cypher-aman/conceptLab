import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import NetworkTopology, { traceLinks, type TraceLink } from './NetworkTopology'
import TraceTerms from './TraceTerms'
import './trace-player.css'

export type ProtocolLink = { name:string; href:string; active:boolean }
export type TraceActor = { name:string; address?:string; kind?:'client'|'server'|'router'|'switch' }
export type TraceEvent = {
  id?:string; from:number; to:number; label:string; detail:string; fields?:string; stopped?:boolean; phase?:string; protocol?:string; visibility?:string
}

export default function TracePlayer({actors,events,title='Trace replay',onSelect,summary,setup,scenario,protocols,initialMessage,basePath,renderFrame,networkLinks,networkActors,evidence,onShareResult}:{
  actors:TraceActor[];events:TraceEvent[];title?:string;
  onShareResult?: (event: TraceEvent) => void;
  onSelect?:(index:number)=>void;summary?:{title:string;detail:string};
  networkLinks?:ReadonlyArray<TraceLink>;networkActors?:TraceActor[];evidence?:(index:number)=>ReactNode;setup?:ReactNode;scenario?:string;protocols?:ProtocolLink[];initialMessage?:string;basePath?:string;renderFrame?:(index:number)=>ReactNode
}) {
  const first=events.length ? 0 : -1
  const initialIndex=initialMessage ? events.findIndex(event=>(event.id??event.label)===initialMessage || event.label===initialMessage) : -1
  const [position,setPosition] = useState(initialIndex>=0?initialIndex:first)
  const [playing,setPlaying] = useState(false)
  const [speed,setSpeed] = useState(1)
  const [view,setView] = useState<'network'|'sequence'>('network')
  const [overview,setOverview] = useState(false)
  const sequenceList=useRef<HTMLOListElement>(null)
  const records=useRef<HTMLDivElement>(null)
  const detailsId=useId()
  const initialScenario=useRef(scenario)
  const current=events[position]
  const phases=Array.from(new Set(events.flatMap(event=>event.phase?[event.phase]:[])))
  const hasPacketFields=events.some(event=>event.protocol)
  const last=position===events.length-1
  const links=networkLinks??traceLinks(events)

  useLayoutEffect(()=>{
    setPlaying(false)
    setPosition(initialScenario.current===scenario&&initialIndex>=0 ? initialIndex : first)
    setOverview(false)
  },[first,scenario,initialIndex])

  useEffect(()=>{
    if (!playing) return
    const timer=window.setTimeout(()=>{
      const next=position+1
      if(next>=events.length){setPlaying(false);return}
      setPosition(next)
      onSelect?.(next)
      if(next===events.length-1)setPlaying(false)
    },2200/speed)
    return ()=>window.clearTimeout(timer)
  },[playing,position,events.length,speed,onSelect])

  useEffect(()=>{
    for(const container of [sequenceList.current,records.current]){
      const selected=container?.querySelector('[data-active=true], [data-selected=true]')
      if(!container || !selected) continue
      const row=selected.getBoundingClientRect()
      const frame=container.getBoundingClientRect()
      if(row.top<frame.top)container.scrollTop+=row.top-frame.top
      else if(row.bottom>frame.bottom)container.scrollTop+=row.bottom-frame.bottom
    }
  },[position,view])

  function select(index:number) {
    setPlaying(false)
    setPosition(index)
    if(index>=0)onSelect?.(index)
  }

  const packetName = current ? actors[current.from]?.name+(current.from!==current.to?' → '+actors[current.to]?.name:'') : ''
  const jumpHref=basePath&&current ? basePath+'?'+new URLSearchParams({case:scenario??'standard',message:current.id??current.label}) : undefined
  const selectedPhase = current?.phase
  const stage=selectedPhase ? phases.indexOf(selectedPhase)+1 : 0
  const chooseEvent=(index:number)=>{
    setOverview(false)
    select(index)
  }

  return <section className="trace-player" aria-label={title}>
    <div className="protocol-desk">
      <div className="protocol-diagram">
        <header className="trace-header">
          {!renderFrame && <div className="trace-modes" aria-label="Diagram view">
            <button aria-pressed={view==='network'} onClick={()=>setView('network')}>Network</button>
            <button aria-pressed={view==='sequence'} onClick={()=>setView('sequence')}>Sequence</button>
          </div>}
          {setup}
          <label>Go to step <select value={position} onChange={event=>chooseEvent(Number(event.target.value))}>
            {events.map((event,i)=><option key={i} value={i}>{i+1}. {event.label}</option>)}
          </select></label>
        </header>
          <div className="trace-transport" aria-label="Playback controls">
            <label>Speed <select value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
              <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
            </select></label>
            <button disabled={position<=first} onClick={()=>chooseEvent(position-1)}>Back</button>
            <button className="primary" disabled={!events.length} onClick={()=>{
              if(playing){setPlaying(false);return}
              setOverview(false)
              if(last){setPosition(first);onSelect?.(first)}
              setPlaying(true)
            }}>{playing?'Pause':last&&events.length?'Replay':'Play'}</button>
            <button disabled={last} onClick={()=>chooseEvent(position+1)}>Next step</button>
            <button disabled={position===first&&!playing} onClick={()=>chooseEvent(first)}>Start over</button>
          </div>
        {renderFrame ? renderFrame(position) : view==='network' ?
          <NetworkTopology actors={networkActors??actors} links={links} current={current} stepKey={position} speed={playing?speed:1}
            label="Network topology"/>
        :
        <div className="trace-sequence" style={{'--actors':actors.length} as CSSProperties}>
          <div className="trace-sequence-head">{actors.map(actor=><b key={actor.name}>{actor.name}</b>)}</div>
          <ol ref={sequenceList}>
            {events.map((event,i)=><li key={i} data-active={i===position} data-seen={i<=position}
              data-direction={event.from===event.to?'local':event.from<event.to?'right':'left'}>
              <button onClick={()=>chooseEvent(i)} aria-current={i===position?'step':undefined}
                aria-label={(i+1)+'. '+actors[event.from].name+' to '+actors[event.to].name+' · '+event.label}
                style={{'--start':Math.min(event.from,event.to)+1,'--end':Math.max(event.from,event.to)+2} as CSSProperties}>
                <b>{event.label}</b><span aria-hidden="true"/>
              </button>
            </li>)}
          </ol>
        </div>
        }
      </div>
      <aside className="trace-detail" aria-labelledby={detailsId} aria-live={playing?'off':'polite'}>
        <div className="protocol-detail-bar"><b>Step details</b><button aria-pressed={overview} onClick={()=>setOverview(!overview)}>Overview</button></div>
        {overview ? <><h4 id={detailsId}>{title}</h4>
          <p className="trace-explanation">{renderFrame ? 'Select an operation to follow the code and see which byte offsets it uses.' : 'Follow the exchange between '+actors.map(actor=>actor.name).join(', ')+'. Choose a stage or a record to see what happens.'}</p>
          <dl className="protocol-overview"><div><dt>{renderFrame?'Operations':'Messages'}</dt><dd>{events.length}</dd></div>{!renderFrame&&<div><dt>Protocols in this trace</dt><dd>{Array.from(new Set(events.flatMap(event=>event.protocol?[event.protocol]:[]))).join(', ')||'Decision trace'}</dd></div>}</dl>
        </> : last&&summary ? <><p className="trace-endpoints">Trace complete</p><h4 id={detailsId}>{summary.title}</h4><p className="trace-explanation">{summary.detail}</p>
          {current && <details><summary>Final message · {current.label}</summary><p>{current.detail}</p><TraceTerms event={current}/>{current.fields&&<pre>{current.fields}</pre>}</details>}
        </> : <>
          <p className="trace-endpoints">{selectedPhase ? 'Stage '+stage+' of '+phases.length+' · '+selectedPhase : (renderFrame?'Operation ':'Message ')+(position+1)+' of '+events.length}</p>
          <h4 id={detailsId}>{current?.label ?? 'Choose a message'}</h4>
          <p className="trace-direction">{packetName}</p>
          {current && <><p className="trace-explanation">{current.detail}</p>
            {current.visibility && <p className="trace-visibility">{current.protocol} · {current.visibility}</p>}
            <TraceTerms key={position} event={current}/>
            {current.fields && <details className="trace-fields" key={'fields-'+position}><summary>Inspect packet and device details</summary><pre>{current.fields}</pre></details>}
          </>}
        </>}
        {last && current && onShareResult && <button type="button" onClick={() => onShareResult(current)}>Explore this result →</button>}
        {evidence&&<div className="trace-extra-evidence">{evidence(position)}</div>}
      </aside>
      <section className="protocol-packet-flow" aria-label={renderFrame?'Operation history':'Packet flow'}>
        <header className="protocol-packet-bar">
          <div className="protocol-packet-title"><h4>{renderFrame?'Operation history':hasPacketFields?'Packet flow':'Trace events'}</h4>
            {jumpHref && <a href={jumpHref}>{renderFrame?'Link to this operation':'Link to this message'} ↗</a>}</div>
        </header>
      <div className="trace-records" ref={records} tabIndex={0} aria-label={hasPacketFields?'Protocol records':'Trace events'}>
        <table aria-label={hasPacketFields?"Protocol records":"Events"}>
          <thead><tr><th scope="col">{renderFrame?'Operation':'Message'}</th>{!renderFrame&&<><th scope="col">Source</th><th scope="col">Destination</th></>}{hasPacketFields&&<><th scope="col">Protocol</th><th scope="col">On the wire</th></>}</tr></thead>
          <tbody>{events.map((event,i)=><tr key={i} data-selected={i===position}>
            <th scope="row"><button aria-current={i===position?'step':undefined} onClick={()=>chooseEvent(i)}><span>{i+1}</span>{event.label}</button></th>
            {!renderFrame&&<><td>{actors[event.from].address??actors[event.from].name}</td><td>{event.to===event.from?'—':actors[event.to].address??actors[event.to].name}</td></>}
            {hasPacketFields&&<><td>{event.protocol ?? '—'}</td><td>{event.visibility ?? '—'}</td></>}
          </tr>)}</tbody>
        </table>
      </div>
      </section>
    </div>
    {protocols&&<details className="trace-other-labs"><summary>Browse related networking labs</summary>
      <nav aria-label="Protocols" className="protocol-links">{protocols.map(protocol=>
        <a key={protocol.href} href={protocol.href} aria-current={protocol.active?'page':undefined}>{protocol.name}</a>)}</nav>
    </details>}
  </section>
}
