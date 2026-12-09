import { useState, type ReactNode } from 'react'
import type { LabBrief } from './labBriefs'
import './lab-session.css'

export type LabMode = { id:string; title:string; brief:LabBrief; panel:ReactNode }

export function LabIntro({brief, hideOutcome=false}:{brief:LabBrief;hideOutcome?:boolean}) {
  return <header className="lab-intro">
    <h3>{brief.title}</h3>
    <p>{brief.setup}</p>
    <dl>
      <div><dt>What to do</dt><dd>{brief.goal}</dd></div>
      {!hideOutcome && <div><dt>Where it ends</dt><dd>{brief.finish}</dd></div>}
    </dl>
  </header>
}

export default function LabSession({modes,initialId,hideOutcome=false}:{modes:LabMode[];initialId?:string;hideOutcome?:boolean}) {
  const [selected,setSelected]=useState(initialId??modes[0].id)
  const active=modes.find(mode=>mode.id===selected)??modes[0]
  return <section className="lab-session" aria-label="Lab activities">
    {modes.length>1&&<nav aria-label="Choose lab activity">
      {modes.map(mode=><button type="button" aria-pressed={mode.id===active.id} onClick={()=>setSelected(mode.id)} key={mode.id}>{mode.title}</button>)}
    </nav>}
    <LabIntro brief={active.brief} hideOutcome={hideOutcome}/>
    <div key={active.id}>{active.panel}</div>
  </section>
}
