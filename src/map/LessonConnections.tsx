import { useState } from 'react'
import type { ShareDraft } from '../lesson/ShareStudio'
import { byId, neighbors, topicHref } from './model'

export default function LessonConnections({ id, saved, onSave, onShare }: { id: string; saved: boolean; onSave: () => void; onShare: (draft: ShareDraft) => void }) {
  const topic = byId.get(id)
  const [selected, setSelected] = useState(0)
  const [copied, setCopied] = useState(false)
  if (!topic) return null
  const local = neighbors(id).filter(link => link.other && link.other.subject === topic.subject)
  const links = [...local.filter(link => link.role === 'uses'), ...local.filter(link => link.role === 'serves'), ...local.filter(link => link.role === 'related')].filter((link, i, all) => all.findIndex(other => other.other.id === link.other.id) === i).slice(0, 3)
  if (!links.length) return null
  const current = links[Math.min(selected, links.length - 1)]
  const text = `${topic.title} ${current.label} ${current.other.title}. ${current.why}`
  return <section className="concept-connections" id="connections" aria-labelledby="connections-title">
    <span className="engagement-eyebrow">THE BIGGER PICTURE</span>
    <div className="connections-head"><div><h2 id="connections-title">See how it connects.</h2><p>Explore the ideas around this lesson.</p></div><button className="connection-save" aria-pressed={saved} onClick={onSave}>{saved ? '★ Saved' : '☆ Save map'}</button></div>
    <div className="connections-map"><div className="connections-origin"><small>THIS LESSON</small><strong>{topic.title}</strong></div><div className="connections-branches">
      {links.map((link, i) => <button key={link.other.id} className="connection-node" aria-pressed={selected === i} onClick={() => { setSelected(i); setCopied(false) }}><small>{link.label}</small><strong>{link.other.title}</strong><span aria-hidden="true">↗</span></button>)}
    </div></div>
    <div className="connection-detail" aria-live="polite"><p>{current.why}</p><a href={topicHref(current.other.id)}>Explore {current.other.title} →</a><button onClick={async () => { try { await navigator.clipboard.writeText(new URL(topicHref(current.other.id), location.href).href); setCopied(true) } catch { setCopied(false) } }}>{copied ? '✓ Link copied' : 'Copy topic link ↗'}</button><button onClick={() => onShare({ text, label: 'Concept connection', badge: 'Connection', url: topicHref(id), visual: { from: topic.title, to: current.other.title, relation: current.label } })}>Make a card</button></div>
  </section>
}
