import { useEffect, useRef, useState, type CSSProperties } from 'react'
import './trace-player.css'

export type TraceActor = { name:string; address?:string }
export type TraceEvent = {
  from:number; to:number; label:string; detail:string; fields?:string; stopped?:boolean; phase?:string; protocol?:string; visibility?:string
}

export default function TracePlayer({actors,events,title='Trace replay',onSelect,summary}:{
  actors:TraceActor[];events:TraceEvent[];title?:string;onSelect?:(index:number)=>void;summary?:{title:string;detail:string}
}) {
  const [position,setPosition] = useState(-1)
  const [playing,setPlaying] = useState(false)
  const [speed,setSpeed] = useState(1)
  const [view,setView] = useState<'network'|'sequence'>('network')
  const sequenceList=useRef<HTMLOListElement>(null)
  const records=useRef<HTMLDivElement>(null)
  const current=events[position]
  const phases=Array.from(new Set(events.flatMap(event=>event.phase?[event.phase]:[])))
  const hasPacketFields=events.some(event=>event.protocol)
  const networkTrace=hasPacketFields || events.some(event=>event.from!==event.to)
  const last=position===events.length-1
  const movement=actors.length>1 ? 100/(actors.length-1) : 0

  useEffect(()=>{
    if (!playing) return
    const timer=window.setTimeout(()=>{
      const next=position+1
      if(next>=events.length){setPlaying(false);return}
      setPosition(next)
      onSelect?.(next)
      if(next===events.length-1)setPlaying(false)
    },950/speed)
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

  return <section className="trace-player" aria-label={title}>
    <div className="trace-header"><h3>{title}</h3><span>{position<0 ? 'Ready' : 'Event '+(position+1)+' of '+events.length}</span></div>
    {networkTrace && <div className="trace-view" aria-label="Trace view">
      <button aria-pressed={view==='network'} onClick={()=>setView('network')}>Network</button>
      <button aria-pressed={view==='sequence'} onClick={()=>setView('sequence')}>Sequence</button>
    </div>}
    {phases.length>0 && <nav className="trace-phases" aria-label="Connection phases">
      {phases.map(phase=><button key={phase} aria-current={current?.phase===phase?'step':undefined}
        onClick={()=>select(events.findIndex(event=>event.phase===phase))}>{phase}</button>)}
    </nav>}
    {view==='network' ? (
    <div className="trace-canvas" style={{'--trace-divisor':actors.length*2} as CSSProperties} aria-label="Event diagram">
      <div className="trace-track" aria-hidden="true">
        {current && <i key={position} data-stopped={current.stopped || undefined}
          style={{'--origin':current.from*movement+'%','--destination':current.to*movement+'%','--travel':Math.min(650,650/speed)+'ms'} as CSSProperties}/>}
      </div>
      <div className="trace-actors" style={{'--actors':actors.length} as CSSProperties}>
        {actors.map(({name,address},i)=><div key={name} data-active={current && (current.from===i || current.to===i)}>
          <span className="trace-node" aria-hidden="true"/><b>{name}</b>{address && <code>{address}</code>}
        </div>)}
      </div>
    </div>
    ) : <div className="trace-sequence" style={{'--actors':actors.length} as CSSProperties}>
      <div className="trace-sequence-head">{actors.map(actor=><b key={actor.name}>{actor.name}</b>)}</div>
      <ol ref={sequenceList}>
        {events.map((event,i)=><li key={i} data-active={i===position} data-seen={i<=position} data-direction={event.from===event.to?'local':event.from<event.to?'right':'left'}>
          <button onClick={()=>select(i)} aria-label={(i+1)+'. '+actors[event.from].name+' to '+actors[event.to].name+' · '+event.label}
            style={{'--start':Math.min(event.from,event.to)+1,'--end':Math.max(event.from,event.to)+2} as CSSProperties}>
            <span>{event.from===event.to?'•':event.from<event.to?'→':'←'}</span>{event.label}
          </button>
        </li>)}
      </ol>
    </div>}
    <div className="trace-transport" aria-label="Playback controls">
      <button className="primary" disabled={!events.length} onClick={()=>{
        if(playing){setPlaying(false);return}
        if(last)setPosition(-1)
        setPlaying(true)
      }}>{playing?'Pause':last&&events.length?'Replay':'Play'}</button>
      <button disabled={position<0} onClick={()=>select(position-1)}>Back</button>
      <button disabled={last} onClick={()=>select(position+1)}>Step</button>
      <button disabled={position<0&&!playing} onClick={()=>select(-1)}>Reset</button>
      <label>Speed <select value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
        <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
      </select></label>
    </div>
    <div className="trace-timeline">
      <ol aria-label="Trace events">
        {events.map((event,i)=><li key={i}><button onClick={()=>select(i)} aria-current={i===position?'step':undefined}>
          <span>{i+1}</span><b>{event.label}</b>
        </button></li>)}
      </ol>
      <div className="trace-detail" aria-live={playing?'off':'polite'}>
        {current ? <><div className="trace-endpoints">{actors[current.from]?.name}{current.from!==current.to&&' → '+actors[current.to]?.name}</div>
          <h4>{current.label}</h4>
          {current.visibility && <p className="trace-visibility">{current.protocol} · {current.visibility}</p>}
          <p>{current.detail}</p>{current.fields&&<pre>{current.fields}</pre>}</>
          : <p>Step through the trace or select an event to see what happened.</p>}
      </div>
    </div>
    {hasPacketFields && <div className="trace-records" ref={records} tabIndex={0} aria-label="Protocol records">
      <table><caption>Protocol records</caption><thead><tr>{['Event','Source','Destination','Protocol','On the wire'].map(name=><th key={name} scope="col">{name}</th>)}</tr></thead>
      <tbody>{events.map((event,i)=><tr key={i} data-selected={i===position}>
        <th scope="row"><button aria-current={i===position?'step':undefined} onClick={()=>select(i)}>{i+1}. {event.label}</button></th>
        <td>{actors[event.from].address??actors[event.from].name}</td><td>{actors[event.to].address??actors[event.to].name}</td>
        <td>{event.protocol}</td><td>{event.visibility}</td>
      </tr>)}</tbody></table>
    </div>}
    {last && summary && <div className="trace-summary" role="status"><h4>{summary.title}</h4><p>{summary.detail}</p></div>}
  </section>
}
