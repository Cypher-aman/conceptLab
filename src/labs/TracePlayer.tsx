import { useEffect, useState, type CSSProperties } from 'react'
import './trace-player.css'

export type TraceActor = { name:string; address?:string }
export type TraceEvent = {
  from:number; to:number; label:string; detail:string; fields?:string; stopped?:boolean
}

export default function TracePlayer({actors,events,title='Trace replay',onSelect}:{
  actors:TraceActor[];events:TraceEvent[];title?:string;onSelect?:(index:number)=>void
}) {
  const [position,setPosition] = useState(-1)
  const [playing,setPlaying] = useState(false)
  const [speed,setSpeed] = useState(1)
  const current=events[position]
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

  function select(index:number) {
    setPlaying(false)
    setPosition(index)
    if(index>=0)onSelect?.(index)
  }

  return <section className="trace-player" aria-label={title}>
    <div className="trace-header"><h3>{title}</h3><span>{position<0 ? 'Ready' : 'Event '+(position+1)+' of '+events.length}</span></div>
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
          <h4>{current.label}</h4><p>{current.detail}</p>{current.fields&&<pre>{current.fields}</pre>}</>
          : <p>Step through the trace or select an event to see what happened.</p>}
      </div>
    </div>
  </section>
}
