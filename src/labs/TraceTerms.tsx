import type { TraceEvent } from './TracePlayer'
import { stepTerms } from './traceGlossary'

export default function TraceTerms({event}:{event:TraceEvent}) {
  const terms=stepTerms(event)
  if(!terms.length)return null
  const list=(items:typeof terms)=><dl>{items.map(({name,meaning})=><div key={name}><dt>{name}</dt><dd>{meaning}</dd></div>)}</dl>
  return <section className="trace-terms" aria-label="Words used in this step">
    <h5>Words used in this step</h5>
    {list(terms.slice(0,3))}
    {terms.length>3&&<details><summary>More terms in this step</summary>{list(terms.slice(3))}</details>}
  </section>
}
