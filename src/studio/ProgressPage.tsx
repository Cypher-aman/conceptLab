import { useState } from 'react'
import { courses } from '../course/model'
import { lessonLink } from '../curriculum'
import { dateKey, type Activity } from './LearningStudio'
import type { ActivityDetails, ActivityEvent } from './activity'
import './studio.css'
import { ProgressAtlas } from './ProgressAtlas'

function dayAgo(offset:number) { const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-offset); return d }
const sampleEvents = [
  {kind:'lesson' as const,title:'Devices and local networks',detail:'Completed a lesson',time:'9:12 AM'},
  {kind:'daily' as const,title:'Internet Protocol',detail:'Practised a Daily Fold question',time:'9:28 AM'},
  {kind:'lesson' as const,title:'Speed, distance and delay',detail:'Completed a lesson',time:'6:40 PM'},
  {kind:'daily' as const,title:'Arrays in memory',detail:'Answered a Daily Fold question correctly',time:'7:05 PM'},
]
export function ProgressPage({ completed, activity, details }: { completed:string[]; activity:Activity; details:ActivityDetails }) {
  const [sample,setSample]=useState(completed.length===0)
  const [selected,setSelected]=useState(dateKey())
  const all=courses.flatMap(c=>c.lessons)
  const networks=courses.find(c=>c.id==='computer-networks')
  const programming=courses.find(c=>c.id==='programming')
  const sampleIds=[...(networks?.lessons.slice(0,8) ?? []),...(programming?.lessons.slice(0,2) ?? [])].map(l=>l.id)
  const done=sample?sampleIds:completed
  const completedLessons=all.filter(l=>done.includes(l.id))
  const courseRows=courses.filter(c=>c.lessons.length).map(course=>({course,count:course.lessons.filter(l=>done.includes(l.id)).length}))
  const grid=Array.from({length:371},(_,i)=>{const d=dayAgo(370-i),key=dateKey(d),count=sample?(i>340 ? (i*17+3)%7<4?(i*11)%4+1:0 : (i*13+5)%17<4?(i*7)%3+1:0):activity[key]??0;return {key,count,date:d}})
  const selectedDay=grid.find(d=>d.key===selected) ?? grid.at(-1)!
  const week=grid.slice(-7).reduce((n,d)=>n+d.count,0)
  const activeDays=grid.filter(d=>d.count>0).length
  const selectedEvents:ActivityEvent[]=sample?Array.from({length:Math.min(selectedDay.count,sampleEvents.length)},(_,i)=>{const e=sampleEvents[(i+Number(selectedDay.key.slice(-2)))%sampleEvents.length]; return { id:String(i), at:'', kind:e.kind, title:e.title, detail:e.detail+' · '+e.time } }):details[selectedDay.key]??[]
  const olderCount=Math.max(0,selectedDay.count-selectedEvents.length)
  return <div className="progress-page"><header className="progress-hero"><div><p className="studio-kicker">YOUR LEARNING / THE BIG PICTURE</p><h1>Look how much<br/><em>you’ve unfolded.</em></h1><p>A clear view of the subjects you’ve explored, what you’ve finished, and where you can go next.</p></div><div className="progress-toggle"><span>{sample?'EXAMPLE PROGRESS':'YOUR PROGRESS'}</span><button onClick={()=>setSample(!sample)}>{sample?'View my progress':'View example'} ↗</button></div></header>
    {sample && <div className="demo-banner"><strong>✦ An example of your learning story</strong><span>These are sample lessons and activity. Your own progress is kept separate.</span><button onClick={()=>setSample(false)}>See my actual progress ↗</button></div>}
    <ProgressAtlas rows={courseRows} done={done} sample={sample} />
    <section className="activity-story"><div className="activity-story-top"><div><p className="studio-kicker">02 / YOUR ACTIVITY</p><h2>What did you<br/><em>learn that day?</em></h2><p>Every square is a day. Select one to see completed lessons and Daily Fold answers recorded on this device.</p></div><div className="activity-metrics"><div><strong>{week}</strong><span>learning actions<br/>this week</span></div><div><strong>{activeDays}</strong><span>active days<br/>in the last year</span></div></div></div><div className="activity-board"><div className="activity-board-head"><div><strong>Your year in learning</strong><span>{sample?'EXAMPLE DATA':'ACTIVITY ON THIS DEVICE'}</span></div><span>LAST 53 WEEKS</span></div><div className="activity-chart-scroll"><div className="activity-chart">{grid.map(item=><button key={item.key} id={`activity-day-${item.key}`} title={`${item.key}: ${item.count} actions`} aria-label={`${item.key}: ${item.count} learning actions`} aria-pressed={item.key===selected} tabIndex={item.key===selected?0:-1} data-level={Math.min(4,item.count)} onClick={()=>setSelected(item.key)} onKeyDown={event=>{const delta=event.key==='ArrowRight'?7:event.key==='ArrowLeft'?-7:event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0;if(!delta)return;event.preventDefault();const position=grid.findIndex(day=>day.key===item.key);const next=grid[Math.max(0,Math.min(grid.length-1,position+delta))];setSelected(next.key);requestAnimationFrame(()=>document.getElementById(`activity-day-${next.key}`)?.focus())}} />)}</div></div><div className="activity-board-bottom"><span>LESS <i data-level="0"/><i data-level="1"/><i data-level="2"/><i data-level="3"/><i data-level="4"/> MORE</span><span>Select a square or use arrow keys to see that day</span></div><div className="day-story" aria-live="polite"><div className="day-story-heading"><div><p className="studio-kicker">{sample?'EXAMPLE DAY':'YOUR DAY'}</p><h3>{selectedDay.date.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</h3><p>{selectedDay.count ? `${selectedDay.count} learning ${selectedDay.count===1?'action':'actions'}` : 'A little room to begin again.'}</p></div><span className="day-story-count">{String(selectedDay.count).padStart(2,'0')}</span></div>{selectedEvents.length>0?<div className="day-story-list">{selectedEvents.map(event=><div className="day-story-event" key={event.id}><span className="day-story-icon" aria-hidden="true">{event.kind==='lesson'?'✓':'✦'}</span><div><small>{event.detail}</small>{event.href?<a href={event.href}>{event.title} ↗</a>:<strong>{event.title}</strong>}</div>{!sample&&event.at&&<time dateTime={event.at}>{new Date(event.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</time>}</div>)}</div>:<p className="day-story-empty">{selectedDay.count?'Details weren’t recorded for this earlier activity.':'No activity recorded. Your next idea will be here whenever you’re ready.'}</p>}{olderCount>0 && selectedEvents.length>0 && <p className="day-story-empty">Plus {olderCount} earlier {olderCount===1?'action':'actions'} without detail.</p>}</div></div></section>
    <section className="progress-recent"><div><p className="studio-kicker">03 / KEEP GOING</p><h2>Make space for<br/><em>what’s next.</em></h2><p>Give your next course a little structure, or try a quick daily question.</p><a href="#/plans">Build a study plan ↗</a><a href="#/daily" className="progress-daily-link">Try today’s Daily Fold ↗</a></div><div>{completedLessons.length?completedLessons.slice(0,6).map((l,i)=><a href={lessonLink(l)} key={l.id}><span>{String(i+1).padStart(2,'0')}</span><strong>{l.title}</strong><span>↗</span></a>):<p>Your completed lessons will appear here.</p>}</div></section></div>
}
