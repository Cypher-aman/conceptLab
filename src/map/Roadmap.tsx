import { useState } from 'react'
import { byId, topicHref, readingHref } from './model'
import './roadmap.css'

const stages = [
  { id:'store', name:'Store letters', question:'How does CAT fit in memory?', before:'An array keeps values in numbered slots. Here each letter takes one byte, and the first slot is numbered zero.', action:'Select the third slot', after:'Slot 2 holds T. Because each slot takes one byte, T lives two bytes after C.', bridge:'A program can give these bytes to TCP in the same order they appear in the array.', topics:['prog.byte','programming.array-memory','prog.address'], test:'If C lives at address 100, where does T live?', choices:['101','102'], correct:1, feedback:'Count two one-byte steps from 100: C at 100, A at 101, T at 102.' },
  { id:'wrap', name:'Wrap the data', question:'How do TCP, IP and a packet fit together?', before:'The computers have already opened a TCP connection. Watch the first letter, C. In this example it travels in its own segment.', action:'Wrap C for delivery', after:'TCP adds its connection and byte-position information. IP wraps that segment in a packet for the server. Ethernet wraps the packet for the first local hop.', bridge:'The next device uses the outer address to receive the frame, then looks inside the IP packet to decide where to forward it.', topics:['cn.tcp','cn.handshake','cn.segment','cn.ip','cn.packet','cn.frame'], test:'Which wrapper names the final computer?',choices:['IP packet','Ethernet frame'],correct:0,feedback:'IP names the server across the network. Ethernet names the next device on this link.' },
  { id:'forward',name:'Cross a router',question:'What changes when C reaches a router?',before:'The first Ethernet frame is addressed to the router. Inside it, the IP packet names the server.',action:'Forward to the server',after:'The router removes the old frame and builds a new one for the next link. The IP destination stays the server. The packet’s remaining hop allowance drops by one.',bridge:'IP can deliver packets in a different order. The receiver uses TCP’s byte positions to reconstruct the original sequence.',topics:['cn.router','cn.ttl','cn.ip','cn.frame'],test:'What survives this hop?',choices:['The original Ethernet frame','The final IP destination'],correct:1,feedback:'The router replaces the local frame. The packet still names the server.'},
  { id:'order',name:'Put bytes in order',question:'What if T arrives before A?',before:'C has already arrived. A is missing, and T arrives early. TCP keeps T in a waiting area called a receive buffer.',action:'Deliver the missing A',after:'The gap closes. TCP can now offer C, A and T in order. Its acknowledgment can move past all three bytes.',bridge:'An ordered stream tells the application which byte comes next. The application still needs a rule for deciding where a message ends.',topics:['cn.stream','cn.receive-buffer','cn.ack','cn.retry'],test:'While A is missing, can the application read T from this stream?',choices:['Yes, T has arrived','Only after A arrives'],correct:1,feedback:'TCP may store T immediately, but the application reads the stream in order.'},
  { id:'read',name:'Finish a message',question:'How does the program know CAT is complete?',before:'Our application sends a length before the letters. The reader has decoded the length as 3 and received C and A so far.',action:'Read the last byte',after:'The third byte fills the last array slot. The reader can now return one complete message to its caller.',bridge:'This is the link to low-level design: the reader owns the message boundary, TCP supplies the ordered bytes, and an array holds the result.',topics:['lld.length','prog.byte-order','lld.message-reader','programming.array-memory'],test:'If the length were 4, would CAT be ready to return?',choices:['Yes, three letters make a word','No, one byte is missing'],correct:1,feedback:'The reader uses the agreed length. With a length of four it waits for one more byte.'},
]
export const roadHref = (id:string) => '#/map/road/'+id
const lessonStage:Record<string,string>={'cn.ip':'forward','cn.tcp':'order','programming.array-memory':'store'}
function Scene({id,changed}:{id:string;changed:boolean}) {
  if(id==='wrap') {
    const data=<b className="road-byte">C</b>
    return changed ? <div className="road-frame">Ethernet frame · to router<div className="road-packet">IP packet · to server<div className="road-segment">TCP segment · first byte<div>{data}</div></div></div></div> : <div className="road-solo">Application byte {data}</div>
  }
  if(id==='forward') return <div><div className="road-hops">{['Laptop','Router','Server'].map((name,i)=><span key={name} data-active={i===(changed?2:1)}>{name}</span>)}</div><div className="road-frame">Local frame → {changed?'server':'router'}<div className="road-packet">IP packet → server · {changed?'3':'4'} hops left<div className="road-segment">TCP carries C</div></div></div></div>
  const storage=id==='store', reading=id==='read'
  return <div><strong>{storage?'Array in memory':reading?'Message length · 3 bytes':'TCP receive buffer'}</strong><div className="road-cells">{['C','A','T'].map((v,i)=>{
    const missing=!changed && (reading?i===2:!storage&&i===1)
    return <div key={v} data-active={changed&&(storage?i===2:true)}><small>{storage?'Slot '+i:'Byte '+(i+1)}</small><b>{missing?'·':v}</b><small>{storage?'Address '+(100+i):missing?'Missing':!reading&&!changed&&i===2?'Waiting':'Available'}</small></div>})}</div></div>
}
function Activity({index}:{index:number}) {
 const s=stages[index]
 const [changed,setChanged]=useState(false), [answer,setAnswer]=useState<number|null>(null)
 return <section className="road-activity"><small>Stop {index+1} of {stages.length}</small><h2>{s.question}</h2><p>{s.before}</p>
 <div className="road-board"><Scene id={s.id} changed={changed}/></div>
 <button className="primary" onClick={()=>setChanged(!changed)}>{changed?'See the starting state':s.action}</button>
 {changed&&<p className="road-result" role="status">{s.after}</p>}
 <fieldset className="road-check"><legend>{s.test}</legend>{s.choices.map((c,i)=><button key={c} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{c}</button>)}
 {answer!==null&&<p role="status"><strong>{answer===s.correct?'Exactly. ':'Look again. '}</strong>{s.feedback}</p>}</fieldset>
 <p className="road-bridge"><b>{index===stages.length-1?'How the subjects connect':'Why the next step follows'}</b>{s.bridge}</p>
 <details><summary>Explore the concepts in this step</summary>{s.topics.map(id=>{const t=byId.get(id)!;return <div className="road-detail" key={id}><a href={topicHref(id)}>{t.title} ↗</a><p>{t.definition}</p><a href={readingHref(t)}>Open worked example →</a></div>})}</details>
 </section>
}
export default function Roadmap({id}:{id?:string}) {
 const index=Math.max(0,stages.findIndex(s=>s.id===id))
 return <><h2>How does a word get from one program to another?</h2><p className="lead">Follow CAT from a laptop’s memory to a server. At each stop, change one thing and see which part of the system does the work.</p>
 <nav className="road-track" aria-label="Learning path">{stages.map((s,i)=><a key={s.id} aria-current={i===index?'step':undefined} href={roadHref(s.id)}><b>{i+1}</b>{s.name}</a>)}</nav>
 <Activity key={index} index={index}/><nav className="road-next" aria-label="Continue learning">{index>0&&<a href={roadHref(stages[index-1].id)}>← {stages[index-1].name}</a>}{index<stages.length-1?<a className="primary" href={roadHref(stages[index+1].id)}>Next · {stages[index+1].name} →</a>:<a className="primary" href="#/map/flow/one-message/1">Apply it to a Java message reader →</a>}</nav></>
}
export function LessonRoad({id}:{id:string}) {
 const index=stages.findIndex(s=>s.id===lessonStage[id])
 if(index<0)return null
 const s=stages[index]
 return <div className="lesson-road"><small>Your place on the learning path · {index+1} of {stages.length}</small><h3>{s.question}</h3><Scene id={s.id} changed={true}/><p>{s.bridge}</p><a className="primary" href={roadHref(s.id)}>Try this step on the roadmap →</a></div>
}
