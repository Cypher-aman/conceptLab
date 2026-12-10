import { useEffect, useState } from 'react'
import './unfold-hero.css'

type DiagramNode = { id: string; x: number; y: number; title: string; detail?: string }
type Diagram = { kind: 'system' | 'network' | 'ai' | 'os'; nodes: DiagramNode[]; edges: [string, string][] }
const system: Diagram = { kind: 'system', nodes: [
  { id: 'client', x: 72, y: 143, title: 'CLIENT', detail: 'request' }, { id: 'gateway', x: 242, y: 70, title: 'GATEWAY', detail: 'direct traffic' },
  { id: 'service', x: 420, y: 70, title: 'SERVICES', detail: 'process' }, { id: 'database', x: 577, y: 145, title: 'DATABASE', detail: 'persist' },
  { id: 'cache', x: 145, y: 393, title: 'CACHE', detail: 'faster access' }, { id: 'queue', x: 510, y: 393, title: 'QUEUE', detail: 'background work' },
], edges: [['client','gateway'],['gateway','service'],['service','database'],['service','cache'],['service','queue'],['cache','database'],['queue','database']] }
const network: Diagram = { kind: 'network', nodes: [
  { id:'device',x:66,y:205,title:'DEVICE',detail:'message' }, { id:'switch',x:192,y:93,title:'SWITCH',detail:'local link' },
  { id:'router',x:325,y:63,title:'ROUTER',detail:'next hop' }, { id:'internet',x:473,y:95,title:'NETWORKS',detail:'forward' },
  { id:'server',x:584,y:205,title:'SERVER',detail:'respond' }, { id:'packet',x:325,y:414,title:'PACKETS',detail:'data in motion' },
], edges:[['device','switch'],['switch','router'],['router','internet'],['internet','server'],['switch','packet'],['packet','server']] }
const ai: Diagram = { kind:'ai', nodes: [
  ...[125,230,335].map((y,i)=>({id:`i${i+1}`,x:95,y,title:'INPUT'})),
  ...[75,165,350,440].map((y,i)=>({id:`h${i+1}`,x:245,y,title:'LAYER'})),
  ...[75,165,350,440].map((y,i)=>({id:`m${i+1}`,x:405,y,title:'LAYER'})),
  ...[125,230,335].map((y,i)=>({id:`o${i+1}`,x:555,y,title:'OUTPUT'})),
], edges:[['i1','h1'],['i1','h2'],['i2','h1'],['i2','h2'],['i2','h3'],['i3','h3'],['i3','h4'],['h1','m1'],['h1','m2'],['h2','m1'],['h2','m2'],['h2','m3'],['h3','m2'],['h3','m3'],['h3','m4'],['h4','m3'],['h4','m4'],['m1','o1'],['m2','o1'],['m2','o2'],['m3','o2'],['m3','o3'],['m4','o3']] }
const operatingSystems: Diagram = { kind:'os', nodes:[
  {id:'apps',x:95,y:104,title:'APPS',detail:'many tasks'}, {id:'scheduler',x:325,y:65,title:'SCHEDULER',detail:'who runs next'},
  {id:'cpu',x:554,y:104,title:'CPU',detail:'instructions'}, {id:'memory',x:125,y:400,title:'MEMORY',detail:'working space'},
  {id:'storage',x:525,y:400,title:'STORAGE',detail:'files and data'},
], edges:[['apps','scheduler'],['scheduler','cpu'],['scheduler','memory'],['scheduler','storage'],['memory','cpu'],['storage','cpu']] }
const topics = [
  { title:'databases.', kind:'database' }, { title:'system design.', kind:'system', diagram:system },
  { title:'computer networks.', kind:'network', diagram:network }, { title:'artificial intelligence.', kind:'ai', diagram:ai },
  { title:'operating systems.', kind:'os', diagram:operatingSystems }, { title:'algorithms.', kind:'algorithms' },
] as const

function ConnectedDiagram({ diagram }: { diagram: Diagram }) {
  const nodes = new Map(diagram.nodes.map(node => [node.id, node]))
  return <svg viewBox="0 0 650 520" className={`unfold-diagram unfold-diagram-${diagram.kind}`} aria-hidden="true">
    <g className="unfold-links">{diagram.edges.map(([from, to], index) => {
      const a = nodes.get(from)!, b = nodes.get(to)!
      return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} style={{ transitionDelay: `${.45 + index * .035}s` }} />
    })}</g>
    {diagram.nodes.map((node, index) => <g key={node.id} className="unfold-node" transform={`translate(${node.x} ${node.y})`} style={{ transitionDelay:`${.1 + index * .08}s` }}>
      {diagram.kind === 'ai' ? <><circle className="unfold-node-halo" r="17"/><circle className="unfold-node-dot" r="7"/></> : diagram.kind === 'network' ? <><circle className="unfold-node-halo" r="29"/><circle className="unfold-node-core" r="22"/><text className="unfold-node-name" textAnchor="middle" y="43">{node.title}</text><text className="unfold-node-detail" textAnchor="middle" y="57">{node.detail}</text></> : <><rect x="-56" y="-37" width="112" height="74" rx="5" className="unfold-node-card"/><circle className="unfold-node-dot" cx="43" cy="-25" r="3"/><text className="unfold-node-name" x="-44" y="-3">{node.title}</text><text className="unfold-node-detail" x="-44" y="15">{node.detail}</text></>}
    </g>)}
  </svg>
}
function DatabaseArt() {
  return <div className="unfold-database" aria-hidden="true"><div className="unfold-db-grid"/><div className="unfold-db-glow"/>{['STORAGE','INDEX','QUERY'].map((name, i) => <div className={`unfold-db-layer unfold-db-layer-${i}`} key={name}><i/><span>{name}</span></div>)}<span className="unfold-db-note unfold-db-note-top">01 / QUERY</span><span className="unfold-db-note unfold-db-note-middle">02 / INDEX</span><span className="unfold-db-note unfold-db-note-bottom">03 / STORAGE</span></div>
}
function AlgorithmArt() {
  return <div className="unfold-algorithms" aria-hidden="true"><div className="unfold-bars">{[45,24,70,15,86,32,60].map((height,i)=><div key={i} style={{height:`${height}%`, transitionDelay:`${i*.07}s`}}><span>{[5,2,8,1,9,3,7][i]}</span></div>)}</div><div className="unfold-algorithm-caption"><span>COMPARE</span><span>DIVIDE</span><span>PUT IT TOGETHER</span></div></div>
}
function TopicArt({ index }: { index: number }) {
  const topic = topics[index]
  if (topic.kind === 'database') return <DatabaseArt/>
  if (topic.kind === 'algorithms') return <AlgorithmArt/>
  return <ConnectedDiagram diagram={topic.diagram}/>
}
export function Hero() {
  const [index, setIndex] = useState(0)
  const [previous, setPrevious] = useState<number | null>(null)
  const [unfolded, setUnfolded] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (reducedMotion) { setUnfolded(true); setPrevious(null); return }
    setUnfolded(false)
    const open = window.setTimeout(() => setUnfolded(true), index === 0 && previous === null ? 350 : 750)
    const clear = window.setTimeout(() => setPrevious(null), 1250)
    return () => { window.clearTimeout(open); window.clearTimeout(clear) }
  }, [index, reducedMotion])
  useEffect(() => {
    if (reducedMotion) return
    const timer = window.setTimeout(() => { setPrevious(index); setIndex((index + 1) % topics.length) }, 6800)
    return () => window.clearTimeout(timer)
  }, [index, reducedMotion])
  return <header id="top" className="unfold-hero">
    <div className="unfold-ambient" aria-hidden="true"/><div className="unfold-halo unfold-halo-one" aria-hidden="true"/><div className="unfold-halo unfold-halo-two" aria-hidden="true"/>
    <div className="unfold-visuals" aria-hidden="true">{topics.map((topic, i) => <div key={topic.kind} className={`unfold-slide${i === index ? ' is-active' : ''}${i === previous ? ' is-exiting' : ''}${i === index && unfolded ? ' is-unfolded' : ''}`}><TopicArt index={i}/></div>)}</div>
    <div className="unfold-content"><h1>Unfold<br/><span key={index} className="unfold-title">{topics[index].title}</span></h1><p>Visual lessons and interactive labs.<br/>See how the ideas come together.</p><a className="unfold-cta" href="#/subjects">Start exploring <span aria-hidden="true">↗</span></a></div>
  </header>
}
