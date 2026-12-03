import { useState } from 'react'
import { concepts, modules, subjects } from '../curriculum'
import { neighbors, readingHref, subjectName, topicHref, topics, type MapTopic } from './model'
import { explorerTopics, labLink } from '../labs/explorerRoutes'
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
export function Compass({topic:t}:{topic:MapTopic}) {
 const links=neighbors(t.id)
 const lesson=readingHref(t)
 const entry=concepts.find(c=>c.id===t.lesson)
 const explorer=entry&&explorerTopics.find(topic=>topic.slug===entry.slug)
 return <section className="compass"><a className="atlas-link" href="#/map">← Choose another topic</a><p className="compass-place">{subjectName(t.subject)} › {system(t)}</p><h1>{t.title}</h1><p className="lead">{t.definition}</p>
 {lesson&&<p className="roadmap-open"><a className="primary" href={lesson}>{t.section?'See the worked example':'Open the lesson'}</a></p>}
 {explorer&&entry&&<p><a className="atlas-link" href={labLink(entry,{message:explorer.step,scenario:'scenario' in explorer ? explorer.scenario : undefined})}>{explorer.label} in the lab ↗</a></p>}
 <div className="compass-relations">{[['uses','What it relies on'],['serves','What uses it'],['related','Other connections']].map(([role,title])=>{const group=links.filter(l=>l.role===role);return group.length>0&&<section key={role}><h2>{title}</h2>{group.map(l=><div className="roadmap-relationship" key={l.other.id}><a href={topicHref(l.other.id)}>{l.other.title}</a><p>{l.why}</p></div>)}</section>})}</div>
 {t.id==='ds.linked-list'&&<Traverse/>}
 {t.id==='cn.tcp'&&<p><a className="atlas-link" href="#/map/road/wrap">Follow TCP and IP through one delivery</a></p>}
 </section>
}
