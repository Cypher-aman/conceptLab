import { useState } from 'react'
import { lessonLink, type Concept } from '../curriculum'
import { design } from '../lessonDesign'
import type { ShareDraft } from './ShareStudio'
import './engagement.css'

export type AhaMoment = { id: string; lessonId: string; section?: string; text: string; note: string; kind?: 'result'; url?: string }
export const choices: Record<string, { options: string[]; correct: number }> = {
  'cn.network-basics': { options: ['They can exchange data over the local network', 'They cannot communicate until the ISP returns'], correct: 0 },
  'cn.ip': { options: ['The final server’s IP address', 'The destination hardware address in every local frame'], correct: 0 },
  'cn.tcp': { options: ['After FR arrives and the missing bytes are in order', 'As soon as OG arrives, before FR'], correct: 0 },
  'programming.array-memory': { options: ['Four spaces', 'Two spaces'], correct: 0 },
}
export const challengeHref = (lesson: Concept) => `#/challenge/${lesson.subjectId}/${lesson.slug}`

export function ChallengeInvite({ lesson, onShare }: { lesson: Concept; onShare: (draft: ShareDraft) => void }) {
  const challenge = design[lesson.id]
  const multipleChoice = choices[lesson.id]
  const [choice, setChoice] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)
  if (!challenge) return null
  return <section className="engagement-challenge" aria-labelledby="challenge-invite-title">
    <div><span className="engagement-eyebrow">PUT IT TO THE TEST</span><h2 id="challenge-invite-title">Can you explain it?</h2>
      <p>Try this question yourself, then invite a friend to think it through.</p></div>
    <div className="engagement-challenge-question"><span>THE QUESTION</span><p>{challenge.challenge}</p>
      {multipleChoice && <fieldset className="challenge-inline-options"><legend>Choose an answer</legend>{multipleChoice.options.map((option, index) => <label key={option}><input type="radio" name="lesson-challenge" checked={choice === index} disabled={revealed} onChange={() => setChoice(index)} />{option}</label>)}</fieldset>}
      {!revealed ? <button type="button" disabled={!!multipleChoice && choice === null} onClick={() => setRevealed(true)}>Check your thinking ↓</button> : <div className="challenge-inline-answer" role="status"><strong>{multipleChoice ? choice === multipleChoice.correct ? 'You got it.' : 'Take another look.' : 'Here’s one way to think about it.'}</strong><p>{challenge.answer}</p></div>}
      <div className="engagement-inline-actions"><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(new URL(challengeHref(lesson), location.href).href); setCopied(true) } catch { setCopied(false) } }}>{copied ? '✓ Challenge link copied' : 'Copy challenge link ↗'}</button>
      <button type="button" onClick={() => onShare({ text: challenge.challenge, label: 'Challenge a friend', badge: 'Challenge', url: challengeHref(lesson) })}>Make a card</button></div>
    </div>
  </section>
}

export function ResultReflection({ lesson, draft, onSave, saved, onShare }: { lesson: Concept; draft: ShareDraft; onSave: (moment: AhaMoment) => void; saved: boolean; onShare: (draft: ShareDraft) => void }) {
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState(false)
  return <section className="result-reflection" aria-label="Your experiment result">
    <span className="engagement-eyebrow">YOUR EXPERIMENT</span><h3>Here’s what happened.</h3><p>{draft.text}</p>
    <label>What surprised you? <span>(optional)</span><textarea value={note} onChange={event => setNote(event.target.value)} placeholder="Add a thought to remember this by" rows={2} /></label>
    <div className="engagement-inline-actions"><button type="button" onClick={() => onSave({ id: `${lesson.id}:result:${draft.text}`, lessonId: lesson.id, section: draft.section, text: draft.text, note, kind: 'result', url: draft.url })}>{saved ? '✓ Result saved' : '☆ Save result'}</button>
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(new URL(draft.url ?? lessonLink(lesson), location.href).href); setCopied(true) } catch { setCopied(false) } }}>{copied ? '✓ Link copied' : 'Copy link ↗'}</button>
      <button type="button" onClick={() => onShare({ ...draft, text: note.trim() ? `${draft.text}\n\nWhat I noticed: ${note.trim()}` : draft.text })}>Make a card</button></div>
  </section>
}

export function ChallengePage({ lesson }: { lesson: Concept }) {
  const challenge = design[lesson.id]
  const [answer, setAnswer] = useState('')
  const [choice, setChoice] = useState<number | null>(null)
  const multipleChoice = choices[lesson.id]
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)
  if (!challenge) return <p>This challenge is unavailable. <a href={lessonLink(lesson)}>Open the lesson →</a></p>
  return <div className="challenge-page">
    <span className="engagement-eyebrow">A STACKUNFOLD CHALLENGE</span>
    <p className="challenge-origin">From {lesson.title}</p>
    <h1>{challenge.challenge}</h1>
    <p>Take a moment to think it through, then compare your reasoning.</p>
    {multipleChoice ? <fieldset className="challenge-choices"><legend>Choose an answer</legend>{multipleChoice.options.map((option, i) => <label key={option}><input type="radio" name="challenge-choice" checked={choice === i} disabled={revealed} onChange={() => setChoice(i)} />{option}</label>)}</fieldset> : <><label htmlFor="challenge-answer">Your thinking <span>(optional, stays on this device)</span></label>
    <textarea id="challenge-answer" value={answer} onChange={event => setAnswer(event.target.value)} placeholder="What do you think?" rows={4} /></>}
    {!revealed ? <button className="challenge-primary" disabled={!!multipleChoice && choice === null} onClick={() => setRevealed(true)}>Reveal explanation ↓</button> : <div className="challenge-explanation"><span className="engagement-eyebrow">{multipleChoice ? choice === multipleChoice.correct ? 'YOU GOT IT' : 'TAKE ANOTHER LOOK' : 'THE EXPLANATION'}</span><p>{challenge.answer}</p><a href={lessonLink(lesson)}>Explore the lesson →</a></div>}
    <button className="challenge-copy" onClick={async () => { try { await navigator.clipboard.writeText(new URL(challengeHref(lesson), location.href).href); setCopied(true) } catch { setCopied(false) } }}>{copied ? '✓ Link copied' : 'Copy challenge link ↗'}</button>
  </div>
}
