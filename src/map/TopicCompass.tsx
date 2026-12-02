import { useState } from 'react'
import { concepts, modules, subjects } from '../curriculum'
import { byId, neighbors, readingHref, subjectName, topicHref, topics, type MapTopic } from './model'
import './compass.css'

function system(t: MapTopic) {
  const lesson = concepts.find(c => c.id === t.lesson)
  return t.system ?? modules.find(m => m.id === lesson?.moduleId)?.title ?? subjectName(t.subject)
}
export function Directory() {
  const [query, setQuery] = useState('')
  const visible = topics.filter(t => [t.title,t.id,system(t),subjectName(t.subject)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <section className="compass"><h1>Topic roadmap</h1><p className="lead">Pick what you’re learning. See where it fits, what it uses, and where you’ll use it next.</p>
    <label className="compass-search">Find a topic<input type="search" placeholder="Try linked list, TCP, or memory" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    {subjects.map(s=>{const group=visible.filter(t=>t.subject===s.id);return group.length>0&&<section key={s.id} className="compass-group"><h2>{s.title}</h2><div>{group.map(t=><a href={topicHref(t.id)} key={t.id}>{t.title} ↗</a>)}</div></section>})}
    {!visible.length&&<p>No matching topic. Try a broader name.</p>}
    <a className="atlas-link" href="#/map/subjects">Explore connections across subjects →</a>
  </section>
}
function Traverse() {
  const [i,setI]=useState(0)
  return <section className="traverse"><h3>Follow a next reference</h3><div className="list-chain">{['A','B','C','End'].map((v,n)=><span key={v} aria-current={i===n?'step':undefined}>{v}</span>)}</div>
  <p role="status">{['The head points to A. Read its next reference to find B.','You reached B through A. Its next reference points to C.','C has no next node. Following its reference ends the walk.','The walk is complete. Reaching C took two links from A.'][i]}</p><button onClick={()=>setI(i===3?0:i+1)}>{i===3?'Return to head':'Follow next →'}</button></section>
}
function SystemView({topic}:{topic:MapTopic}) {
  const relations = neighbors(topic.id)
  const consumers = relations.filter(r => r.role === 'serves')
  const supports = relations.filter(r => r.role === 'uses')
  const [upper,setUpper] = useState(0)
  const [lower,setLower] = useState(Math.max(0,supports.findIndex(r => r.label === 'builds on')))
  function peer(items:typeof relations, index:number, select:(n:number)=>void, label:string) {
    const edge = items[index]
    if (!edge) return null
    return <div className="system-peer"><small>{label}</small>
      {items.length>1 ? <select aria-label={label} value={index} onChange={e=>select(Number(e.target.value))}>{items.map((r,i)=><option key={r.other.id} value={i}>{r.other.title}</option>)}</select> : <b>{edge.other.title}</b>}
      <a href={topicHref(edge.other.id)}>Center map here ↗</a></div>
  }
  if (!consumers.length && !supports.length) return null
  return <section className="system-view" aria-label="System context diagram">
    {peer(consumers,upper,setUpper,'Uses or receives help from this topic')}
    {consumers[upper]&&<p className="system-wire">↑ {consumers[upper].why}</p>}
    <div className="system-focus"><small>You are learning</small><strong>{topic.title}</strong></div>
    {supports[lower]&&<p className="system-wire">↓ {supports[lower].why}</p>}
    {peer(supports,lower,setLower,'This topic relies on')}
  </section>
}
export function Compass({topic:t}:{topic:MapTopic}) {
 const links=neighbors(t.id)
 const lesson=readingHref(t)
 return <section className="compass"><a className="atlas-link" href="#/map">← Choose another topic</a><p className="compass-place">{subjectName(t.subject)} › {system(t)}</p><h1>{t.title}</h1><p className="lead">{t.definition}</p>
 <SystemView topic={t}/>
 <div className="compass-relations">{[['uses','What it relies on'],['serves','What uses it'],['related','Other connections']].map(([role,title])=>{const group=links.filter(l=>l.role===role);return group.length>0&&<section key={role}><h2>{title}</h2>{group.map(l=><details key={l.other.id}><summary><strong>{t.title}</strong> {l.label} <strong>{l.other.title}</strong></summary><p>{l.why}</p><a href={topicHref(l.other.id)}>Explore {l.other.title} →</a></details>)}</section>})}</div>
 {t.id==='ds.linked-list'&&<Traverse/>}
 {lesson&&<a className="primary" href={lesson}>{t.section?'See the worked example':'Open the lesson'} →</a>}
 {t.id==='cn.tcp'&&<a className="atlas-link" href="#/map/road/wrap">Follow TCP and IP through one delivery →</a>}
 </section>
}
