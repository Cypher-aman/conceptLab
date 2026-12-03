import { useId, type CSSProperties } from 'react'
import type { TraceActor, TraceEvent } from './TracePlayer'
import './network-topology.css'

export type TraceLink = readonly [number,number]

export function traceLinks(events:TraceEvent[]):TraceLink[] {
  const links=new Map<string,TraceLink>()
  for(const {from,to} of events){
    if(from===to)continue
    const pair:TraceLink=from<to?[from,to]:[to,from]
    links.set(pair.join(':'),pair)
  }
  return [...links.values()]
}

export function shortestPath(links:ReadonlyArray<TraceLink>,from:number,to:number):number[] {
  const queue=[[from]]
  const visited=new Set([from])
  for(const path of queue){
    const node=path.at(-1)!
    if(node===to)return path
    for(const [left,right] of links){
      const neighbor=left===node?right:right===node?left:undefined
      if(neighbor===undefined||visited.has(neighbor))continue
      visited.add(neighbor)
      queue.push([...path,neighbor])
    }
  }
  return [from]
}

export function topologyLanes(count:number,links:ReadonlyArray<TraceLink>) {
  const lanes:number[][]=[]
  for(let index=0;index<count;index++){
    const path=shortestPath(links,0,index)
    const depth=path.at(-1)===index?path.length-1:1
    const lane=lanes[depth]??(lanes[depth]=[])
    lane.push(index)
  }
  return lanes
}

function Device({kind}:{kind: NonNullable<TraceActor['kind']>}) {
  return <svg aria-hidden="true" viewBox="0 0 80 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    {kind==='client' ? <><rect x="13" y="8" width="54" height="37" rx="3"/><path d="M13 45 4 55h72l-9-10M10 55v4h60v-4M20 15h40v23H20zM32 50h16"/></>
      : kind==='router' ? <><path d="M14 35 40 25l26 10v14L40 59 14 49V35Zm0 0 26 10 26-10M40 45v14M27 38V13m26 25V13"/><circle cx="27" cy="11" r="2"/><circle cx="53" cy="11" r="2"/><path d="m46 51 4-2m4-2 4-2"/></>
      : kind==='switch' ? <><rect x="9" y="27" width="62" height="22" rx="7"/><path d="M16 35h7m6 0h7m6 0h7m6 0h7M16 42h7m6 0h7m6 0h7m6 0h7"/></>
      : <><rect x="17" y="7" width="46" height="49" rx="5"/><path d="M18 23h44M18 39h44M25 15h4m-4 16h4m-4 16h4m23-32h3m-3 16h3m-3 16h3"/></>}
  </svg>
}

export default function NetworkTopology({actors,links,current,stepKey,label='Network topology'}:{
  actors:TraceActor[];links:ReadonlyArray<TraceLink>;current?:Pick<TraceEvent,'label'|'from'|'to'|'stopped'>;
  stepKey?:string|number;label?:string
}) {
  const marker=useId()
  const lanes=topologyLanes(actors.length,links)
  const path=current?shortestPath(links,current.from,current.to):[]
  const active=new Map(path.slice(1).map((node,index)=>{const previous=path[index];return [[Math.min(previous,node),Math.max(previous,node)].join(':'),previous]}))
  const draw=(stacked:boolean)=>{
    const viewWidth=stacked?320:Math.max(450,lanes.length*128)
    const maxPerLane=Math.max(1,...lanes.map(lane=>lane.length))
    const viewHeight=stacked?Math.max(180,lanes.length*102):Math.max(200,maxPerLane*96+30)
    const places=actors.map((_,index)=>{
      const column=lanes.findIndex(lane=>lane.includes(index))
      const lane=lanes[column]
      const row=lane.indexOf(index)
      const along=(column+.5)/lanes.length
      const across=lane.length===1&&lanes.length===3&&!stacked?(column===1?.39:.59):(row+.5)/lane.length
      return stacked?[across*viewWidth,along*viewHeight]:[along*viewWidth,across*viewHeight]
    })
    const prefix=marker+(stacked?'stack':'wide')
    const motionId=prefix+'-motion'
    const duration=Math.min(.9,.45*path.length)+'s' 
    return <div className={'network-topology-map '+(stacked?'topology-stack':'topology-wide')}
      style={{'--topology-aspect':viewWidth+'/'+viewHeight} as CSSProperties}>
      <svg aria-hidden="true" viewBox={'0 0 '+viewWidth+' '+viewHeight}>
        <defs><marker id={prefix} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 1 L 9 5 L 0 9" fill="none" stroke="context-stroke" strokeWidth="1.6"/></marker></defs>
        {links.map(([a,b])=>{
          const key=[Math.min(a,b),Math.max(a,b)].join(':')
          const source=active.get(key)
          const start=source===b?b:a
          const finish=start===a?b:a
          const [x,y]=places[start]
          const [u,v]=places[finish]
          const fraction=stacked?.40:.42
          const midX=x+(u-x)*fraction
          const midY=y+(v-y)*fraction
          const dx=u-x,dy=v-y
          const d='M '+(x+dx*.12)+' '+(y+dy*.12)+' L '+midX+' '+midY+' L '+(u-dx*.12)+' '+(v-dy*.12)
          return <path key={source===undefined?key:key+'-'+stepKey} d={d} className="topology-link" data-active={source!==undefined}
            markerMid={source!==undefined?'url(#'+prefix+')':undefined} vectorEffect="non-scaling-stroke"/>
        })}
        {path.length>1&&<circle className="topology-packet" r="5" key={stepKey} visibility="hidden">
          <set attributeName="visibility" to="visible" begin={motionId+'.begin'} dur={duration}/>
          <animateMotion id={motionId} begin="indefinite" dur={duration} path={'M '+path.map(index=>places[index].join(' ')).join(' L ')}
            ref={element=>{(element as SVGAnimationElement|null)?.beginElement?.()}}/>
        </circle>}
      </svg>
      {actors.map(({name,address,kind},index)=>{
        const [x,y]=places[index]
        return <div className="topology-device" key={name} data-active={path.includes(index)}
          data-stop={current?.stopped&&current.to===index||undefined}
          style={{left:100*x/viewWidth+'%',top:100*y/viewHeight+'%',maxWidth:(stacked?Math.min(45,92/maxPerLane):Math.min(26,91/lanes.length))+'%'}}>
          <Device kind={kind??(index===0?'client':'server')}/><b>{name}</b>{address&&<code>{address}</code>}
        </div>
      })}
    </div>
  }
  const location=current&&(current.from===current.to?'At '+actors[current.from].name:path.map(index=>actors[index].name).join(' → '))
  return <div className="network-topology" aria-label={label} role="group">
    <div className="topology-caption"><b>{current?.label??'Select a step to see the path'}</b>{location&&<span>{location}</span>}</div>
    {links.length>0&&<p className="topology-key">Solid arrow · this step. Dashed link · other links in the setup.</p>}
    {draw(false)}
    {draw(true)}
  </div>
}
