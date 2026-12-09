import { useState } from 'react'
import { lessonLink, type Concept } from '../curriculum'
import './studio.css'

export function SectionQuiz({ lesson, section, answer }: { lesson: Concept; section?: string; answer: string }) {
  const [revealed,setRevealed] = useState(false)
  const [copied,setCopied] = useState(false)
  const part = lesson.sections.find(item => item.id === section)
  if (!part || !answer) return <p>This quiz link is incomplete. <a href={lessonLink(lesson)}>Open the lesson →</a></p>
  return <div className="section-quiz"><p className="studio-kicker">A QUESTION FROM {lesson.title.toUpperCase()}</p><h1>A question about<br/><em>{part.title.toLowerCase()}.</em></h1><p>Take a moment to think it through. Then compare your reasoning with the lesson.</p><label>Your thinking <span>(optional)</span><textarea rows={4} placeholder="How would you explain it?" /></label>{!revealed ? <button className="section-quiz-primary" onClick={()=>setRevealed(true)}>See the lesson excerpt ↓</button> : <div className="section-quiz-answer"><p className="studio-kicker">FROM THE LESSON</p><p>{answer.slice(0,1200)}</p><a href={lessonLink(lesson,part.id)}>Read this section →</a></div>}<button className="section-quiz-copy" onClick={async()=>{try { await navigator.clipboard.writeText(location.href);setCopied(true) } catch {setCopied(false)} }}>{copied?'✓ Link copied':'Copy quiz link ↗'}</button></div>
}
