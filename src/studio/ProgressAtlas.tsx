import { useState } from 'react'
import { lessonLink } from '../curriculum'
import { courses, type Course } from '../course/model'
import './progress-atlas.css'

type Row = { course: Course; count: number }
type Point = { x:number; y:number; lesson:Course['lessons'][number]; done:boolean }
type Cluster = Row & { x:number; y:number; color:string; points:Point[] }
const colors = ['#a85f00', '#a85f00', '#a85f00', '#a85f00', '#a85f00', '#a85f00']
const demoSubjects = [
  { id:'computer-networks', count:7, titles:['Devices and local networks','Messages and wrappers','How a switch learns','Internet Protocol','Routing packets','DNS and discovery','TCP connections','TLS and secure connections','HTTP and the web','Network troubleshooting'] },
  { id:'programming', count:5, titles:['Arrays in memory','Merge sort','Variables and values','Functions and scope','Recursion','Objects and references','Runtime errors','Working with files'] },
  { id:'databases', count:4, titles:['Tables and relationships','Queries and filters','Database indexes','Transactions','Query planning','Isolation levels','Replication','Data modeling'] },
  { id:'operating-systems', count:3, titles:['Processes and threads','CPU scheduling','Memory and pages','Virtual memory','File systems','Concurrency','System calls','Input and output'] },
  { id:'high-level-design', count:4, titles:['Scaling a service','Load balancing','Caching','Message queues','Service boundaries','Reliability patterns','Data partitioning','Observability'] },
  { id:'low-level-design', count:3, titles:['Modeling objects','Interfaces and contracts','Composition','Design patterns','State machines','Testing boundaries','Dependency design','Refactoring'] },
]
function exampleRows(): { rows:Row[]; done:string[] } {
  const template=courses.flatMap(course=>course.lessons)[0]
  const done:string[]=[]
  const rows=demoSubjects.flatMap(subject=>{const course=courses.find(item=>item.id===subject.id);if(!course||!template)return [];const lessons=subject.titles.map((title,i)=>{const id=`atlas-demo-${subject.id}-${i}`;if(i<subject.count)done.push(id);return {...template,id,title,subjectId:subject.id,summary:'A sample lesson to show how your learning map can grow.'}});return [{course:{...course,lessons},count:subject.count}]})
  return {rows,done}
}
const starOffsets: [number, number][] = [[-45,-39],[-102,-72],[-151,-43],[-184,-91],[-113,-139],[-45,-116],[26,-145],[78,-112],[125,-142],[155,-77],[101,-41],[58,15],[122,47],[166,95],[108,137],[40,117],[-14,158],[-71,120],[-131,148],[-168,87],[-110,54],[-54,55],[9,72],[-205,11],[202,-13],[10,-68]]
const backdropStars = Array.from({length:65},(_,i)=>({x:18+(i*179)%864,y:13+(i*83)%420,r:i%7===0?1.2:.65}))
function linksFor(cluster:Cluster) { return cluster.points.map((point,i)=>{ const previous=[{x:cluster.x,y:cluster.y},...cluster.points.slice(0,i)]; const parent=previous.reduce((nearest,candidate)=>(candidate.x-point.x)**2+(candidate.y-point.y)**2<(nearest.x-point.x)**2+(nearest.y-point.y)**2?candidate:nearest); return {point,parent} }) }
function layout(rows:Row[], done:string[]):Cluster[] {
  const count=rows.length
  return rows.map((row,index)=>{
    const spots = [[155,145],[435,128],[730,145],[210,315],[475,305],[740,315]]
    const x=count===1?450:count===2?245+index*390:spots[index%spots.length][0]
    const y=count<=3?(index%2===0?220:185):spots[index%spots.length][1]
    const scale=count>3?.55:count===1?1.25:.9
    const angle=count>3?[0,1.05,-.75,2.1,-1.45,.48][index%6]:index*.65
    const points=row.course.lessons.map((lesson,i)=>{const offset=starOffsets[i%starOffsets.length]; const ring=Math.floor(i/starOffsets.length); const dx=offset[0]*Math.cos(angle)-offset[1]*Math.sin(angle); const dy=offset[0]*Math.sin(angle)+offset[1]*Math.cos(angle); return {lesson,done:done.includes(lesson.id),x:x+dx*scale+(ring?8*ring:0),y:y+dy*scale+(ring?10*ring:0)}})
    return {...row,x,y,color:colors[index%colors.length],points}
  })
}
function wrap(ctx:CanvasRenderingContext2D, text:string, max:number):string[] { const lines:string[]=[]; let line=''; for(const word of text.split(/\s+/)){const next=line?`${line} ${word}`:word;if(line&&ctx.measureText(next).width>max){lines.push(line);line=word}else line=next}if(line)lines.push(line);return lines }
function downloadAtlas(clusters:Cluster[], doneCount:number, sample:boolean) {
  const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=1400;const ctx=canvas.getContext('2d');if(!ctx)return false
  ctx.fillStyle='#f4f3ef';ctx.fillRect(0,0,1400,1400);ctx.strokeStyle='#d4d1c9';ctx.lineWidth=2;ctx.strokeRect(50,50,1300,1300)
  ctx.fillStyle='#66666d';ctx.font='700 22px system-ui';ctx.fillText('STACKUNFOLD   /   LEARNING ATLAS',100,112)
  ctx.fillStyle='#121214';ctx.font='700 72px system-ui';ctx.fillText('A map of what I know.',100,215)
  ctx.fillStyle='#66666d';ctx.font='27px system-ui';ctx.fillText(`${doneCount} lessons completed  ·  ${clusters.filter(c=>c.count>0).length} subjects explored${sample?'  ·  EXAMPLE':''}`,100,270)
  const left=100, top=320, width=1200,height=590
  ctx.fillStyle='#eeece6';ctx.beginPath();ctx.roundRect(left,top,width,height,20);ctx.fill()
  ctx.save();ctx.translate(left+40,top+15);ctx.scale(1.24,1.24)
  backdropStars.forEach(star=>{ctx.fillStyle='#8e857855';ctx.beginPath();ctx.arc(star.x,star.y,star.r,0,Math.PI*2);ctx.fill()})
  for(let i=1;i<clusters.length;i++){ctx.strokeStyle='#a99f9080';ctx.lineWidth=1;ctx.setLineDash([4,8]);ctx.beginPath();const parent=clusters.length>3&&i===3?clusters[0]:clusters[i-1];ctx.moveTo(parent.x,parent.y);ctx.lineTo(clusters[i].x,clusters[i].y);ctx.stroke()}ctx.setLineDash([])
  clusters.forEach(cluster=>{linksFor(cluster).forEach(({point:p,parent})=>{ctx.strokeStyle=p.done?cluster.color+'aa':'#a49d9070';ctx.lineWidth=p.done?1.4:.9;ctx.beginPath();ctx.moveTo(parent.x,parent.y);ctx.lineTo(p.x,p.y);ctx.stroke()});cluster.points.forEach(p=>{if(p.done){ctx.shadowColor=cluster.color;ctx.shadowBlur=10}ctx.fillStyle=p.done?cluster.color:'#aaa69e';ctx.beginPath();ctx.arc(p.x,p.y,p.done?4.5:3,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0});ctx.fillStyle='#faf9f5';ctx.strokeStyle=cluster.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cluster.x,cluster.y,26,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#121214';ctx.textAlign='center';ctx.font='700 14px system-ui';ctx.fillText(`${cluster.count} / ${cluster.course.lessons.length}`,cluster.x,cluster.y+5);ctx.font='600 15px system-ui';ctx.fillText(cluster.course.title,cluster.x,cluster.y+48)});ctx.restore();ctx.textAlign='left'
  ctx.fillStyle='#a35a00';ctx.font='700 20px system-ui';ctx.fillText('YOUR SUBJECTS',100,970)
  clusters.forEach((cluster,index)=>{const x=100+(index%2)*610,y=1015+Math.floor(index/2)*75;ctx.fillStyle='#121214';ctx.font='700 23px system-ui';ctx.fillText(cluster.course.title,x,y);ctx.textAlign='right';ctx.fillStyle=cluster.color;ctx.font='700 21px system-ui';ctx.fillText(`${cluster.count} / ${cluster.course.lessons.length}`,x+545,y);ctx.textAlign='left';ctx.fillStyle='#66666d';ctx.font='18px system-ui';const titles=cluster.points.filter(p=>p.done).slice(0,2).map(p=>p.lesson.title);const copy=titles.length?titles.join('  /  '):'Your first lesson is waiting.';ctx.fillText(wrap(ctx,copy,540)[0] ?? '',x,y+26)})
  ctx.strokeStyle='#d4d1c9';ctx.beginPath();ctx.moveTo(100,1280);ctx.lineTo(1300,1280);ctx.stroke();ctx.fillStyle='#66666d';ctx.font='20px system-ui';ctx.fillText('One lesson at a time.',100,1320);ctx.textAlign='right';ctx.fillStyle='#121214';ctx.font='700 24px system-ui';ctx.fillText('StackUnfold',1300,1320)
  const link=document.createElement('a');link.download=sample?'stackunfold-example-atlas.png':'stackunfold-learning-atlas.png';link.href=canvas.toDataURL('image/png');link.click();return true
}
export function ProgressAtlas({ rows, done, sample }: { rows:Row[]; done:string[]; sample:boolean }) {
  const example=sample?exampleRows():null
  const clusters=layout(example?.rows ?? rows,example?.done ?? done);const [chosen,setChosen]=useState<string | null>(null);const [activeCourse,setActiveCourse]=useState<string | null>(null);const [downloaded,setDownloaded]=useState(false)
  const focusCourse=clusters.some(cluster=>cluster.course.id===activeCourse)?activeCourse:null
  const selected=clusters.flatMap(c=>c.points.map(point=>({...point,course:c.course}))).find(p=>p.lesson.id===chosen)
  const total=clusters.reduce((n,c)=>n+c.count,0)
  return <section className="progress-atlas" aria-labelledby="progress-atlas-title">
    <div className="progress-atlas-head"><p className="studio-kicker">01 / YOUR LEARNING ATLAS</p><h2 id="progress-atlas-title">Your learning, <em>connected.</em></h2><p className="progress-atlas-subtitle">Every dot is a lesson. As you finish them, your map comes to life.</p><div className="progress-atlas-action"><button className="progress-atlas-download" onClick={()=>setDownloaded(downloadAtlas(clusters,total,sample))}>Download {sample?'example':'my Atlas'} <span aria-hidden="true">↓</span></button><span className="progress-atlas-status" role="status">{downloaded?'Download started.':''}</span></div></div>
    <div className="progress-atlas-frame"><div className="progress-atlas-top"><div><span>{sample?'THE LEARNING ATLAS / EXAMPLE':'THE LEARNING ATLAS / YOUR PROGRESS'}</span><strong>Your ideas,<br/><em>taking shape.</em></strong><p>A living map of the ideas you’ve explored.</p></div><div className="atlas-map-stats"><span><strong>{total}</strong> LESSONS COMPLETED</span><span><strong>{clusters.filter(c=>c.count>0).length}</strong> SUBJECTS EXPLORED</span></div></div>
      <div className="progress-atlas-stage"><aside className="atlas-index" aria-label="Filter the map by subject"><div className="atlas-index-title"><span>YOUR SUBJECTS</span><button onClick={()=>{setActiveCourse(null);setChosen(null)}}>VIEW ALL</button></div><div className="atlas-index-list">{clusters.map((cluster,i)=><button className="atlas-index-item" key={cluster.course.id} aria-pressed={focusCourse===cluster.course.id} onClick={()=>{setActiveCourse(focusCourse===cluster.course.id?null:cluster.course.id);setChosen(null)}}><span className="atlas-index-ring" style={{background:`conic-gradient(var(--accent) ${cluster.count/cluster.course.lessons.length*360}deg, var(--line) 0deg)`}}><span>{String(i+1).padStart(2,'0')}</span></span><span className="atlas-index-copy"><strong>{cluster.course.title}</strong><small>{cluster.count} of {cluster.course.lessons.length} lessons</small></span><span className="atlas-index-arrow" aria-hidden="true">↗</span></button>)}</div><p>Select a subject to focus your map.</p></aside>
      <div className="progress-atlas-map"><svg viewBox="0 0 900 450" role="group" aria-label="Learning map. Select a lesson dot to see details.">
        <defs><radialGradient id="atlas-map-glow"><stop className="atlas-gradient-inner" stopColor="#625b54" stopOpacity=".35"/><stop className="atlas-gradient-outer" offset="1" stopColor="#353331" stopOpacity="0"/></radialGradient><filter id="atlas-star-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4"/></filter></defs><rect width="900" height="450" fill="url(#atlas-map-glow)"/>
        {backdropStars.map((star,i)=><circle key={i} cx={star.x} cy={star.y} r={star.r} fill="#eadac3" opacity={i%4===0?.35:.16}/>)}
        {clusters.slice(1).map((cluster,i)=><line key={cluster.course.id} x1={clusters.length>3&&i===2?clusters[0].x:clusters[i].x} y1={clusters.length>3&&i===2?clusters[0].y:clusters[i].y} x2={cluster.x} y2={cluster.y} stroke="#a89178" strokeOpacity=".35" strokeDasharray="4 9"/>)}
        {clusters.map(cluster=><g key={cluster.course.id} opacity={focusCourse&&focusCourse!==cluster.course.id?.5:1}>{linksFor(cluster).map(({point,parent})=><line key={point.lesson.id} x1={parent.x} y1={parent.y} x2={point.x} y2={point.y} stroke={point.done?cluster.color:'#81776c'} strokeOpacity={point.done?.65:.28}/>)}{cluster.points.map(point=><g key={point.lesson.id} className="progress-atlas-point" role="button" tabIndex={0} aria-label={`${point.lesson.title}, ${point.done?'completed':'not completed'}`} aria-pressed={point.lesson.id===chosen} onClick={()=>{setChosen(point.lesson.id);setActiveCourse(cluster.course.id)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setChosen(point.lesson.id);setActiveCourse(cluster.course.id)}}}><circle cx={point.x} cy={point.y} r="12" fill="transparent"/>{point.done&&<circle cx={point.x} cy={point.y} r="9" fill={cluster.color} opacity=".55" filter="url(#atlas-star-glow)"/>}<circle className={`atlas-star ${point.done ? 'is-complete' : 'is-upcoming'}`} cx={point.x} cy={point.y} r={point.done?4.5:3} fill={point.done?cluster.color:'#81776c'}/>{point.lesson.id===chosen&&<circle cx={point.x} cy={point.y} r="10" fill="none" stroke="#f4efe7" strokeWidth="1.5"/>}</g>)}<circle className="atlas-course-hub" cx={cluster.x} cy={cluster.y} r="27" fill="#353331" stroke={cluster.color} strokeWidth="2"/><text x={cluster.x} y={cluster.y+5} textAnchor="middle" className="progress-atlas-ratio">{cluster.count} / {cluster.course.lessons.length}</text><text x={cluster.x} y={cluster.y+48} textAnchor="middle" className="progress-atlas-course">{cluster.course.title}</text></g>)}
      </svg></div></div><div className="progress-atlas-legend"><span><i className="atlas-legend-done"/> Completed lesson</span><span><i className="atlas-legend-next"/> Still to explore</span><span>Select a dot to see the lesson</span></div></div>
    <div className="progress-atlas-detail" aria-live="polite">{selected?<><div><span>{selected.done?'COMPLETED LESSON':'NEXT TO EXPLORE'} / {selected.course.title.toUpperCase()}</span><strong>{selected.lesson.title}</strong><p>{selected.lesson.summary}</p></div>{selected.lesson.id.startsWith('atlas-demo-')?<span className="atlas-example-note">EXAMPLE LESSON</span>:<a href={lessonLink(selected.lesson)}>Open lesson <span aria-hidden="true">↗</span></a>}</>:<><div><span>EXPLORE YOUR MAP</span><strong>Every dot has a story.</strong><p>Choose a dot to see the lesson behind it.</p></div><div className="atlas-subject-count">{clusters.map(c=><span key={c.course.id}><i style={{background:"var(--accent)"}}/>{c.course.title} <b>{c.count}/{c.course.lessons.length}</b></span>)}</div></>}</div>
  </section>
}
