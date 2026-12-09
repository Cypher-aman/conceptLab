import { useMemo, useState } from 'react'
import { concepts, lessonLink } from '../curriculum'
import type { NewActivity } from './activity'
import { design } from '../lessonDesign'
import { courses } from '../course/model'
import { downloadReceipt } from './receipt'
import './studio.css'

export type Activity = Record<string, number>
export type DailyAttempts = Record<string, boolean[]>
const questions = [
  { id:'cn.network-basics', answers:['They can exchange data locally', 'Neither host can communicate'], correct:0 },
  { id:'cn.ip', answers:['The final server’s IP address', 'Every link’s destination hardware address'], correct:0 },
  { id:'cn.tcp', answers:['After the missing earlier bytes arrive', 'As soon as the later bytes arrive'], correct:0 },
  { id:'programming.array-memory', answers:['Four spaces', 'Two spaces'], correct:0 },
]
export function dateKey(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}` }
function offsetDate(days: number) { const d = new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+days); return d }
function dayNumber(key: string) { const [y,m,d] = key.split('-').map(Number); return Math.floor(Date.UTC(y,m-1,d)/86400000) }
function streakFor(attempts: DailyAttempts, today: string) { let count=0; let day=dayNumber(today); if (attempts[today]?.length !== 3) day--; const days = new Set(Object.entries(attempts).filter(([,v])=>v.length===3).map(([key])=>dayNumber(key))); while (days.has(day)) { count++; day-- } return count }

export function LearningStudio({ completed, activity, daily, setDaily, recordActivity }: { completed: string[]; activity: Activity; daily: DailyAttempts; setDaily: (fn:(v:DailyAttempts)=>DailyAttempts)=>void; recordActivity: (event:NewActivity) => void }) {
  const today = dateKey()
  const day = dayNumber(today)
  const dailyQuestions = useMemo(() => Array.from({length:3},(_,i)=>questions[(day+i)%questions.length]),[day])
  const progress = daily[today] ?? []
  const current = dailyQuestions[progress.length]
  const [copied, setCopied] = useState('')
  const [posterStatus, setPosterStatus] = useState('')
  const streak=streakFor(daily,today)
  const grid = Array.from({length:98},(_,i)=>{ const date=offsetDate(i-97); const key=dateKey(date); return { key, count:activity[key] ?? 0 } })
  const weekly=grid.slice(-7).reduce((sum,item)=>sum+item.count,0)
  const recentAnswers=grid.slice(-7).flatMap(item=>daily[item.key] ?? [])
  const previousAnswers=grid.slice(-14,-7).flatMap(item=>daily[item.key] ?? [])
  const accuracy=recentAnswers.length ? Math.round(recentAnswers.filter(Boolean).length / recentAnswers.length * 100) : undefined
  const previousAccuracy=previousAnswers.length ? Math.round(previousAnswers.filter(Boolean).length / previousAnswers.length * 100) : undefined
  const weeklyText=weekly ? `${weekly} learning actions in the past seven days.${accuracy !== undefined ? ` Daily Fold accuracy: ${accuracy}%.` : ''}${accuracy !== undefined && previousAccuracy !== undefined ? ` ${accuracy === previousAccuracy ? 'Steady' : accuracy > previousAccuracy ? 'Up' : 'Down'} ${Math.abs(accuracy-previousAccuracy)} points from last week.` : ''}` : 'Your weekly recap will appear as you learn.'
  const receipt = `StackUnfold Daily Fold · ${today}\n${progress.map(value=>value?'🟩':'⬛').join('')}\n${progress.filter(Boolean).length}/${dailyQuestions.length} correct · ${streak} day streak\n${new URL('#/studio', location.href).href}`
  async function copy(value:string, id:string) { try { await navigator.clipboard.writeText(value); setCopied(id) } catch { setCopied('error') } }
  function answer(correct:boolean) { if(progress.length>=3)return; setDaily(previous => { const old=previous[today]??[]; return old.length!==progress.length ? previous : {...previous,[today]:[...old,correct]} }); const lesson=concepts.find(item=>item.id===current.id); recordActivity({ kind:'daily', title:lesson?.title ?? 'Daily Fold', detail:correct?'Answered a Daily Fold question correctly':'Practised a Daily Fold question', href:lesson ? lessonLink(lesson) : '#/daily' }) }
  function poster() {
    const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=1000; const ctx=canvas.getContext('2d');if(!ctx)return
    ctx.fillStyle='#f3f1eb';ctx.fillRect(0,0,1400,1000);ctx.fillStyle='#a35a00';ctx.font='600 20px sans-serif';ctx.fillText('STACKUNFOLD  /  MY COMPUTING MAP',90,100)
    ctx.fillStyle='#171715';ctx.font='700 68px sans-serif';ctx.fillText('The things I’m unfolding.',90,185)
    ctx.font='25px sans-serif';ctx.fillStyle='#67625c';ctx.fillText(`${completed.length} lessons completed · saved on this device`,90,235)
    let y=315
    for (const course of courses.filter(course=>course.lessons.length)) { const total=course.lessons.length, done=course.lessons.filter(c=>completed.includes(c.id)).length; ctx.fillStyle='#171715';ctx.font='700 28px sans-serif';ctx.fillText(course.title,90,y);ctx.fillStyle='#746e63';ctx.font='20px sans-serif';ctx.fillText(`${done} / ${total}`,1120,y); ctx.fillStyle='#dfdbd2';ctx.fillRect(90,y+20,1120,9);ctx.fillStyle='#ae640a';ctx.fillRect(90,y+20,1120*done/total,9);y+=105;if(y>900)break }
    const a=document.createElement('a');a.download='stackunfold-my-atlas.png';a.href=canvas.toDataURL('image/png');a.click();setPosterStatus('Poster downloaded.')
  }
  return <div className="learning-studio">
    <header className="studio-hero"><div><p className="studio-kicker">YOUR LEARNING / IN MOTION</p><h1>Every little<br/><em>thing adds up.</em></h1><p>A place to notice what you’ve learned, make a little progress, and keep going.</p></div><div className="studio-hero-number"><span>LESSONS COMPLETED</span><strong>{String(completed.length).padStart(2,'0')}</strong><small>on this device</small></div></header>
    <div className="studio-columns"><section className="daily-fold" aria-labelledby="daily-fold-title"><div className="studio-section-top"><span className="studio-kicker">A LITTLE EVERY DAY</span><span className="studio-date">{today}</span></div><h2 id="daily-fold-title">The Daily Fold<span>.</span></h2><p>Three small questions. One good reason to come back.</p><div className="fold-dots" aria-label={`${progress.length} of 3 questions answered`}>{dailyQuestions.map((_,i)=><span key={i} data-state={i<progress.length?(progress[i]?'correct':'incorrect'):'pending'} />)}</div>
    {current ? <div className="fold-question"><small>QUESTION {progress.length+1} / 3</small><h3>{design[current.id]?.challenge}</h3><div>{current.answers.map((_,i)=>{ const index=(i+day+progress.length)%current.answers.length; const answerText=current.answers[index]; return <button key={answerText} onClick={()=>answer(index===current.correct)}>{answerText}<span>↗</span></button>})}</div></div> : <div className="fold-result"><span className="studio-kicker">TODAY’S RECEIPT</span><h3>{progress.filter(Boolean).length} of 3, unfolded.</h3><p>Par is 3 correct. Come back tomorrow for another set.</p><div className="receipt-grid">{progress.map((v,i)=><span key={i}>{v?'🟩':'⬛'}</span>)}</div><div className="receipt-actions"><button onClick={()=>copy(receipt,'daily')}>{copied==='daily'?'✓ Copied':'Copy spoiler-free result ↗'}</button><button onClick={()=>downloadReceipt('The Daily Fold.', `${progress.filter(Boolean).length} of 3 correct · ${streak} day streak`, progress, 'stackunfold-daily-fold.png')}>Download result ↓</button></div></div>}
    {progress.length===3 && [7,30,100].includes(streak) && <div className="streak-milestone"><strong>✦ {streak} days of showing up.</strong><p>A small streak worth celebrating.</p><button onClick={()=>downloadReceipt(`${streak} days of learning.`, 'A StackUnfold streak milestone', Array(Math.min(streak,30)).fill(true), 'stackunfold-streak.png')}>Download milestone card ↓</button></div>}<div className="fold-footer"><span><strong>{streak}</strong> day streak</span><span>Progress is private to this browser.</span></div></section>
    <section className="studio-atlas"><p className="studio-kicker">YOUR COMPUTING MAP</p><h2>See how far<br/>you’ve come.</h2><p>Every completed lesson adds another point to your map.</p><div className="atlas-progress-art" aria-hidden="true">{Array.from({length:48},(_,i)=><i key={i} data-filled={i < Math.min(48, Math.ceil(completed.length/Math.max(1,concepts.length)*48))}/>)}</div><div className="atlas-count"><strong>{completed.length}</strong><span>of {concepts.length} lessons<br/>completed</span></div><button onClick={poster}>Download my Atlas poster ↓</button><span role="status">{posterStatus}</span></section></div>
    <section className="activity-section"><div className="activity-heading"><div><p className="studio-kicker">THE SMALL THINGS COUNT</p><h2>Your activity<span>.</span></h2><p>A little history of the learning you’ve done here.</p></div><div><strong>{weekly}</strong><span> learning actions<br/>in the last 7 days</span></div></div><div className="activity-grid" role="img" aria-label="Learning activity over the last 98 days">{grid.map(item=><span key={item.key} title={`${item.key}: ${item.count} learning actions`} data-level={Math.min(4,item.count)} />)}</div><div className="activity-foot"><span>14 WEEKS · LOCAL TO THIS BROWSER</span><span>LESS <i data-level="0"/><i data-level="1"/><i data-level="2"/><i data-level="3"/><i data-level="4"/> MORE</span></div><div className="weekly-recap"><div><span className="studio-kicker">YOUR WEEK IN LAYERS</span><p>{weeklyText}</p></div><button disabled={!weekly} onClick={()=>copy(`My week in layers · ${weeklyText}\n${new URL('#/studio',location.href).href}`,'week')}>{copied==='week'?'✓ Copied':'Copy recap ↗'}</button></div></section>
    <section className="studio-next"><div><p className="studio-kicker">KEEP THE THREAD GOING</p><h2>Make a plan.<br/>Then make it yours.</h2><p>Choose a course and build a day-by-day learning plan.</p></div><div>{courses.filter(c=>c.lessons.length).map(c=><a key={c.id} href={'#/subjects/'+c.id}>{c.title}<span>Plan course ↗</span></a>)}</div></section>
    {copied==='error' && <p role="status">Could not copy. Check your browser’s clipboard permissions.</p>}
  </div>
}
