import { useEffect, useRef, useState } from 'react'
import { documentResource, exportHar, makeBrowserEngine, prepareLab, subresources, type Entry, type Profile, type Problem, type Resource } from './browserEngine'
import './browser-lab.css'

const scenarios = {
  server:{ label:'Slow orders API', symptom:'The storefront appears quickly. The order history arrives late.', change:'Use the warmed orders cache', evidence:'orders.json:wait' },
  body:{ label:'Slow hero image', symptom:'The order history appears quickly. The hero image takes longer to finish.', change:'Use the compact image', evidence:'hero.svg:body' },
  error:{ label:'Unavailable orders API', symptom:'The storefront opens, but the order history is missing.', change:'Restore the orders service', evidence:'orders.json:status' },
  cache:{ label:'Repeat visit and revalidation', symptom:'Explore which assets are reused on a second visit.', change:'Change the test configuration', evidence:'hero.svg:status' },
} as const
type View = 'Headers' | 'Payload' | 'Preview' | 'Response' | 'Initiator' | 'Timing'
const types = ['All','Document','Fetch','Stylesheet','Image']
const views:View[] = ['Headers','Payload','Preview','Response','Initiator','Timing']
const ms = (value: number) => Math.round(value) + ' ms'
const size = (value: number) => value < 1024 ? value+' B' : (value/1024).toFixed(1)+' KB'
const status = (entry: Entry) => entry.error ?? entry.status ?? 'Pending'
const elapsed = (entry: Entry) => (entry.ended ?? performance.now()) - entry.started

export default function BrowserLab({ initialProblem = 'server' }: { initialProblem?: Problem }) {
  const [problem, setProblem] = useState<Problem>(initialProblem)
  const [profile, setProfile] = useState<Profile>('default')
  const [fixed, setFixed] = useState(false)
  const [cache, setCache] = useState(false)
  const [keep, setKeep] = useState(false)
  const [record, setRecord] = useState(true)
  const [blocking, setBlocking] = useState('')
  const [filter, setFilter] = useState('')
  const [type, setType] = useState('All')
  const [failures, setFailures] = useState(false)
  const [entries, setEntries] = useState<Entry[]>([])
  const [rendered, setRendered] = useState<Entry[]>([])
  const [selected, setSelected] = useState('')
  const [view, setView] = useState<View>('Headers')
  const [sort, setSort] = useState('start')
  const [busy, setBusy] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [evidence, setEvidence] = useState('')
  const [diagnosed, setDiagnosed] = useState(false)
  const [passed, setPassed] = useState(false)
  const [baseline, setBaseline] = useState(0)
  const engine = useRef<ReturnType<typeof makeBrowserEngine> | null>(null)
  if (!engine.current) engine.current = makeBrowserEngine()
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => { active.current?.abort(); active.current=null }, [])
  const scenario=scenarios[problem]
  const rows=entries.filter(entry =>
    (type==='All'||entry.type===type) && (!failures||entry.error||(entry.status??0)>=400) &&
    [entry.name,entry.initiator,String(status(entry))].some(value=>value.toLowerCase().includes(filter.toLowerCase())))
  if (sort==='duration') rows.sort((a,b)=>elapsed(b)-elapsed(a))
  if (sort==='size') rows.sort((a,b)=>b.bytes-a.bytes)
  const detail=entries.find(entry=>entry.id===selected)
  const timelineStart=entries[0]?.started??0
  const timelineEnd=Math.max(timelineStart+1,...entries.map(entry=>entry.ended??performance.now()))
  const offsets=(start:number,end:number) => ({left:(start-timelineStart)/(timelineEnd-timelineStart)*100+'%',width:(end-start)/(timelineEnd-timelineStart)*100+'%'})

  async function run(replay?: Resource) {
    if (active.current) return
    const controller=new AbortController()
    active.current=controller
    setBusy(true); setStatusText('Recording requests…')
    if (!keep && !replay) { setEntries([]); setSelected('') }
    if (!replay) { setRendered([]); setPassed(false) }
    try {
      const root=await prepareLab()
      if (controller.signal.aborted) throw new Error('Cancelled')
      const send=(resource:Resource)=>engine.current!(root,resource,{problem,profile,fixed,bypassCache:cache,blocking},controller.signal,entry=>{
        if(active.current!==controller)return
        if(record)setEntries(previous=>previous.some(row=>row.id===entry.id)?previous.map(row=>row.id===entry.id?entry:row):[...previous,entry])
        if(entry.ended!==null)setRendered(previous=>[...previous.filter(row=>row.name!==entry.name),entry])
      })
      if(replay){await send(replay);setStatusText('Request replay finished.');return}
      const doc=await send(documentResource)
      if(doc.error||doc.status!==200){setStatusText(doc.error??'Document failed to load.');return}
      const results=await Promise.all(subresources.map(send))
      const subject=results.find(entry=>entry.name===(problem==='body'||problem==='cache'?'hero.svg':'orders.json'))
      if (controller.signal.aborted) {setStatusText('Load cancelled.');return}
      if (!subject || subject.error) {setStatusText('A request was blocked or failed. Inspect the trace.');return}
      const duration=elapsed(subject)
      if (!fixed && problem!=='cache') setBaseline(duration)
      if (diagnosed && (problem==='cache' ? subject.status===304&&!cache : fixed && subject.status===200 && (problem==='error'||(baseline>0&&duration<baseline*.65)))) {
        setPassed(true)
        setStatusText(problem==='cache'?'Verified: the second load got a 304 and reused the cached body.':'Verified: the affected request recovered. Compare the new trace with the original.')
      } else setStatusText('Page load finished. Select a request to inspect its evidence.')
    } catch(error) {
      if(active.current===controller)setStatusText(error instanceof Error?error.message:'Lab could not start.')
    } finally {
      if(active.current===controller){active.current=null;setBusy(false)}
    }
  }

  function changeProblem(value:Problem){
    engine.current = makeBrowserEngine()
    setFilter(''); setFailures(false); setType('All'); setBlocking(''); setProfile('default'); setCache(false); setRecord(true); setView('Headers')
    setProblem(value);setFixed(false);setDiagnosed(false);setPassed(false);setBaseline(0);setEntries([]);setRendered([]);setSelected('');setEvidence('');setStatusText('')
  }

  function checkEvidence(value:string) {
    setEvidence(value)
    const feature=value.split(':').at(-1)
    const supported=detail&&detail.ended!==null&&!detail.error&&(
      problem==='server'&&detail.headersAt!==null&&detail.headersAt-detail.started>550 ||
      problem==='body'&&detail.headersAt!==null&&detail.ended-detail.headersAt>450 ||
      problem==='error'&&detail.status===503 ||
      problem==='cache'&&detail.status===304
    )
    if(value===scenario.evidence&&supported){
      setDiagnosed(true)
      if(problem==='cache')setPassed(true)
      setStatusText(problem==='cache'?'Verified. The conditional request got a 304 and the browser lab used the saved body.':'Evidence accepted. Apply the change and reload to verify it.')
    } else {
      setStatusText(feature==='status'?'Compare the response code on the affected resource.':'Compare waiting for headers with receiving the body on the affected request.')
    }
  }

  function saveHar(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(exportHar(entries),null,2)],{type:'application/json'}))
    const link=document.createElement('a');link.href=url;link.download='stackunfold-network.har';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }

  const html=rendered.find(entry=>entry.type==='Document'&&entry.status===200)
  const hero=rendered.find(entry=>entry.type==='Image'&&!entry.error&&Boolean(entry.body))
  const orders=rendered.find(entry=>entry.type==='Fetch')
  return <section className="browser-lab" aria-label="Browser network lab">
    <header className="browser-lab-heading">
      <div><small>Network inspector</small><h2>Investigate a page load</h2><p>{scenario.symptom}</p></div>
      <label>Case <select disabled={busy} value={problem} onChange={e=>changeProblem(e.target.value as Problem)}>
        {Object.entries(scenarios).map(([value,item])=><option key={value} value={value}>{item.label}</option>)}
      </select></label>
    </header>
    <div className="browser-lab-demo">
      <div className="browser-lab-address">Field Supply <span>/ shop.html</span></div>
      <div className="browser-lab-page">
        {html ? <><div><b>Field Supply</b><p>{orders?.status===200?'Order 1042 · Shipped':orders?.status===503?'Orders temporarily unavailable':orders?.error?'Orders could not load':'Loading orders…'}</p></div>
          {hero&&<img src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(hero.body)} alt="Mountain illustration" />}</> :
          <p>{busy?'Loading the document…':'Load the storefront to capture a trace.'}</p>}
      </div>
    </div>
    <details className="bench-help"><summary>How to read this capture</summary>
      <p>Reload to request the storefront. The document starts first, then its stylesheet, orders and image load. Select a resource name to open its details.</p>
      <p>Each bar begins when its request starts. Blue measures the wait for response headers. Orange measures time spent receiving the body. Open Timing for the numbers.</p>
      <p>Preserve log keeps your previous load for comparison. Disable lab cache forces fresh bodies. Replay sends only the selected request. Export HAR saves the recorded requests and timings.</p>
    </details>
    <div className="browser-lab-tools">
      <button className="primary" disabled={busy} onClick={()=>void run()}>Reload storefront</button>
      {busy&&<button onClick={()=>active.current?.abort()}>Cancel load</button>}
      <button disabled={busy||!entries.length} onClick={()=>{setEntries([]);setSelected('')}}>Clear</button>
      <button disabled={!entries.some(entry=>entry.ended!==null)} onClick={saveHar}>Export HAR</button>
      <label><input disabled={busy} type="checkbox" checked={record} onChange={e=>setRecord(e.target.checked)}/> Record</label>
      <label><input disabled={busy} type="checkbox" checked={keep} onChange={e=>setKeep(e.target.checked)}/> Preserve log</label>
      <label><input disabled={busy} type="checkbox" checked={cache} onChange={e=>setCache(e.target.checked)}/> Disable lab cache</label>
      <label>Profile <select disabled={busy} value={profile} onChange={e=>setProfile(e.target.value as Profile)}>
        <option value="default">Default</option><option value="slow">Slow connection</option><option value="offline">Offline</option>
      </select></label>
    </div>
    <details className="browser-lab-config"><summary>Request blocking and case settings</summary>
      <label>Block resource names containing <input disabled={busy} value={blocking} onChange={e=>setBlocking(e.target.value)} placeholder="e.g. hero.svg" /></label>
      {problem!=='cache'&&<label><input disabled={busy} type="checkbox" checked={fixed} onChange={e=>setFixed(e.target.checked)}/> {scenario.change}</label>}
    </details>
    <div className="browser-lab-tools browser-lab-filters">
      <label>Filter <input type="search" value={filter} placeholder="Name or status" onChange={e=>setFilter(e.target.value)}/></label>
      <label>Type <select value={type} onChange={e=>setType(e.target.value)}>{types.map(item=><option key={item}>{item}</option>)}</select></label>
      <label>Sort <select value={sort} onChange={e=>setSort(e.target.value)}><option value="start">Start time</option><option value="duration">Slowest first</option><option value="size">Largest first</option></select></label>
      <label><input type="checkbox" checked={failures} onChange={e=>setFailures(e.target.checked)}/> Failed only</label>
    </div>
    <p className="browser-lab-scroll-hint">Swipe the request table to see duration and waterfall. Tap a request to inspect it below.</p>
    <div className="browser-lab-table" tabIndex={0} aria-label="Captured requests, scroll to see all columns">
      <table><thead><tr><th>Resource</th><th>Status</th><th>Type</th><th>Initiator</th><th>Body</th><th>Duration</th><th>Waterfall</th></tr></thead>
        <tbody>{rows.map(entry=><tr key={entry.id} aria-selected={selected===entry.id}>
          <th scope="row"><button onClick={()=>{setSelected(entry.id);setEvidence('')}}>{entry.name}</button></th>
          <td>{status(entry)}</td><td>{entry.type}</td><td>{entry.initiator}</td><td>{size(entry.bytes)}</td><td>{ms(elapsed(entry))}</td>
          <td><div className="browser-lab-bar" aria-hidden="true">
            <i style={offsets(entry.started,entry.headersAt??entry.ended??performance.now())}/>
            {entry.headersAt!==null&&<i style={offsets(entry.headersAt,entry.ended??performance.now())}/>}
          </div></td>
        </tr>)}</tbody>
      </table>
      {!rows.length&&<p className="browser-lab-empty">{entries.length?'No requests match the filters.':'No requests captured yet.'}</p>}
    </div>
    {detail&&<section className="browser-lab-detail" aria-label={detail.name+' details'}>
      <h3>{detail.name}</h3><div className="browser-lab-tools">
        {views.map(name=><button key={name} aria-pressed={view===name} onClick={()=>setView(name)}>{name}</button>)}
        <button disabled={busy} onClick={()=>void run({name:detail.name,type:detail.type,initiator:'Manual replay'})}>Replay request</button>
      </div>
      {view==='Headers'&&<><dl><dt>Request URL</dt><dd>{detail.url}</dd><dt>Request method</dt><dd>GET</dd><dt>Status</dt><dd>{status(detail)} <button aria-pressed={evidence===detail.name+':status'} onClick={()=>checkEvidence(detail.name+':status')}>Use status as evidence</button></dd></dl>
        <h3>Request headers</h3><pre>{detail.requestHeaders.map(([key,value])=>key+': '+value).join('\n')||'No custom request headers'}</pre>
        <h3>Response headers</h3><pre>{detail.responseHeaders.map(([key,value])=>key+': '+value).join('\n')||'No response headers'}</pre></>}
      {view==='Payload'&&<><h4>Query parameters</h4><dl>{Array.from(new URL(detail.url).searchParams, ([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl><p>This GET request sends its settings in the URL and has an empty request body.</p></>}
      {view==='Initiator'&&<><h4>What started this request?</h4><p className="initiator-chain">{detail.initiator} → {detail.name}</p><p>{detail.initiator==='Navigation'?'Loading the storefront starts the document request.':detail.initiator==='Manual replay'?'You replayed this individual request in the inspector.':'After the storefront document returned, the lab requested this resource for the page.'}</p></>}
      {view==='Preview'&&(detail.type==='Image'&&detail.body?<img src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(detail.body)} alt="Captured mountain illustration" />:<pre>{detail.body.slice(0,16000)||detail.error||'No response body'}</pre>)}
      {view==='Response'&&<pre>{detail.status===304?'304 · empty response body. Preview reads the cached copy.':detail.body.slice(0,16000)||detail.error||'No response body'}{detail.body.length>16000&&'\n… preview clipped; the HAR contains the recorded response body.'}</pre>}
      {view==='Timing'&&<div className="browser-lab-tools">
        <button aria-pressed={evidence===detail.name+':wait'} onClick={()=>checkEvidence(detail.name+':wait')}>Waiting for headers · {detail.headersAt===null?'—':ms(detail.headersAt-detail.started)}</button>
        <button aria-pressed={evidence===detail.name+':body'} onClick={()=>checkEvidence(detail.name+':body')}>Receiving body · {detail.ended===null||detail.headersAt===null?'—':ms(detail.ended-detail.headersAt)}</button>
      </div>}
    </section>}
    <div className="browser-lab-footer"><p role="status">{passed&&<strong>Case verified. </strong>}{statusText||'Capture a load, inspect the affected resource, and select its evidence.'}</p>
      <p>Requests run in this browser against a local fixture service. Colors show measured time to headers and body transfer. The fixture controls the delays.</p></div>
  </section>
}
