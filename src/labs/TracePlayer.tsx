import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import './trace-player.css'

export type TraceActor = { name:string; address?:string; kind?:'client'|'server'|'router' }
export type TraceEvent = {
  from:number; to:number; label:string; detail:string; fields?:string; stopped?:boolean; phase?:string; protocol?:string; visibility?:string
}

function Device({kind}:{kind: NonNullable<TraceActor['kind']>}) {
  return <svg aria-hidden="true" viewBox="0 0 80 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    {kind==='client' ? <><rect x="13" y="8" width="54" height="37" rx="3"/><path d="M13 45 4 55h72l-9-10M10 55v4h60v-4M20 15h40v23H20zM32 50h16"/></>
      : kind==='router' ? <><path d="M14 35 40 25l26 10v14L40 59 14 49V35Zm0 0 26 10 26-10M40 45v14M27 38V13m26 25V13"/><circle cx="27" cy="11" r="2"/><circle cx="53" cy="11" r="2"/><path d="m46 51 4-2m4-2 4-2"/></>
      : <><rect x="17" y="7" width="46" height="49" rx="5"/><path d="M18 23h44M18 39h44M25 15h4m-4 16h4m-4 16h4m23-32h3m-3 16h3m-3 16h3"/></>}
  </svg>
}

export default function TracePlayer({actors,events,title='Trace replay',onSelect,summary,transit,setup,scenario}:{
  actors:TraceActor[];events:TraceEvent[];title?:string;
  onSelect?:(index:number)=>void;summary?:{title:string;detail:string};
  transit?:{name:string;detail:string};setup?:ReactNode;scenario?:string
}) {
  const first=events.length ? 0 : -1
  const [position,setPosition] = useState(first)
  const [playing,setPlaying] = useState(false)
  const [speed,setSpeed] = useState(1)
  const [view,setView] = useState<'walkthrough'|'inspector'>('walkthrough')
  const sequenceList=useRef<HTMLOListElement>(null)
  const records=useRef<HTMLDivElement>(null)
  const detailsId=useId()
  const current=events[position]
  const phases=Array.from(new Set(events.flatMap(event=>event.phase?[event.phase]:[])))
  const hasPacketFields=events.some(event=>event.protocol)
  const last=position===events.length-1
  const movement=actors.length>1 ? 100/(actors.length-1) : 0

  useLayoutEffect(()=>{
    setPlaying(false)
    setPosition(first)
  },[first,scenario])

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
  const selectedPhase = current?.phase
  const stage=selectedPhase ? phases.indexOf(selectedPhase)+1 : 0
  const advance=() => select(last ? first : position+1)
  const changeView=(next: typeof view) => {
    setPlaying(false)
    setView(next)
  }

  const explanation = <aside className="trace-detail" aria-labelledby={detailsId} aria-live={playing?'off':'polite'}>
    <p className="trace-endpoints">{selectedPhase ?? title}</p>
    <h4 id={detailsId}>{current?.label ?? 'Choose a message'}</h4>
    {current ? <>
      <p className="trace-direction">{packetName}</p>
      <p className="trace-explanation">{current.detail}</p>
      {current.visibility && <p className="trace-visibility">{current.protocol} · {current.visibility}</p>}
      {view==='inspector' && current.fields && <pre>{current.fields}</pre>}
    </> : <p>Run an attempt to inspect the messages.</p>}
  </aside>

  return <section className="trace-player" aria-label={title}>
    <header className="trace-header">
      <div className="trace-modes" aria-label="Lab views">
        <button aria-pressed={view==='walkthrough'} onClick={()=>changeView('walkthrough')}>Walkthrough</button>
        <button aria-pressed={view==='inspector'} onClick={()=>changeView('inspector')}>Inspector</button>
      </div>
      {setup}
    </header>
    {view==='walkthrough' ? <>
      {phases.length>0 && <nav className="trace-stagebar" aria-label="Connection progress">
        <span>Stage {stage} of {phases.length}</span>
        <div className="trace-stage-progress" aria-hidden="true">{phases.map((phase,i)=><i key={phase} data-seen={i<stage}/>)}</div>
        <label>Jump to <select value={selectedPhase ?? ''} onChange={e=>select(events.findIndex(event=>event.phase===e.target.value))}>
          {phases.map(phase=><option key={phase}>{phase}</option>)}
        </select></label>
      </nav>}
      {explanation}
      <div className="trace-canvas" style={{'--trace-divisor':actors.length*2} as CSSProperties} aria-label="Message path">
        <div className="trace-message" data-stopped={current?.stopped || undefined}>
          <b>{current?.label ?? 'Select a message'}</b>{packetName && <span>{packetName}</span>}
        </div>
        <div className="trace-track" aria-hidden="true">
          {current && <i key={position} data-stopped={current.stopped || undefined}
            style={{'--origin':current.from*movement+'%','--destination':current.to*movement+'%','--travel':Math.min(750,750/speed)+'ms'} as CSSProperties}/>}
        </div>
        {transit && <div className="trace-transit"><Device kind="router"/><b>{transit.name}</b><span>{transit.detail}</span></div>}
        <div className="trace-actors" style={{'--actors':actors.length} as CSSProperties}>
          {actors.map(({name,address,kind},i)=><div key={name} data-active={current && (current.from===i || current.to===i)}>
            <Device kind={kind ?? (i===0 ? 'client' : 'server')}/><b>{name}</b>{address && <code>{address}</code>}
          </div>)}
        </div>
      </div>
      {last && summary && <div className="trace-summary" role="status"><h4>{summary.title}</h4><p>{summary.detail}</p></div>}
      <footer className="trace-guided-controls" aria-label="Walkthrough controls">
        <button disabled={position<=first} onClick={()=>select(position-1)}>← Back</button>
        <span>{current ? (position+1)+' / '+events.length : 'Ready'}</span>
        <button className="primary" disabled={!events.length} onClick={advance}>{last?'Start over':'Next message →'}</button>
      </footer>
    </> : <>
      <div className="trace-inspector">
        <div className="trace-sequence" style={{'--actors':actors.length} as CSSProperties}>
          <div className="trace-sequence-head">{actors.map(actor=><b key={actor.name}>{actor.name}</b>)}</div>
          <ol ref={sequenceList}>
            {events.map((event,i)=><li key={i} data-active={i===position} data-seen={i<=position}
              data-direction={event.from===event.to?'local':event.from<event.to?'right':'left'}>
              <button onClick={()=>select(i)} aria-current={i===position?'step':undefined}
                aria-label={(i+1)+'. '+actors[event.from].name+' to '+actors[event.to].name+' · '+event.label}
                style={{'--start':Math.min(event.from,event.to)+1,'--end':Math.max(event.from,event.to)+2} as CSSProperties}>
                <b>{event.label}</b><span aria-hidden="true"/>
              </button>
            </li>)}
          </ol>
        </div>
        {explanation}
      </div>
      <div className="trace-transport" aria-label="Playback controls">
        <button disabled={position<=first} onClick={()=>select(position-1)}>Back</button>
        <button disabled={last} onClick={()=>select(position+1)}>Step</button>
        <button disabled={!events.length} onClick={()=>{
          if(playing){setPlaying(false);return}
          if(last){setPosition(first);onSelect?.(first)}
          setPlaying(true)
        }}>{playing?'Pause':last&&events.length?'Replay':'Play'}</button>
        <button disabled={position===first&&!playing} onClick={()=>select(first)}>Reset</button>
        <label>Speed <select value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
          <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
        </select></label>
      </div>
      <div className="trace-records" ref={records} tabIndex={0} aria-label={hasPacketFields?'Protocol records':'Trace events'}>
        <table><caption>{hasPacketFields?'Protocol records':'Trace events'}</caption>
          <thead><tr><th scope="col">Message</th><th scope="col">Direction</th>{hasPacketFields&&<><th scope="col">Protocol</th><th scope="col">On the wire</th></>}</tr></thead>
          <tbody>{events.map((event,i)=><tr key={i} data-selected={i===position}>
            <th scope="row"><button aria-current={i===position?'step':undefined} onClick={()=>select(i)}><span>{i+1}</span>{event.label}</button></th>
            <td>{actors[event.from].name}{event.to!==event.from&&' → '+actors[event.to].name}</td>
            {hasPacketFields&&<><td>{event.protocol ?? '—'}</td><td>{event.visibility ?? '—'}</td></>}
          </tr>)}</tbody>
        </table>
      </div>
      {last && summary && <div className="trace-summary" role="status"><h4>{summary.title}</h4><p>{summary.detail}</p></div>}
    </>}
  </section>
}
