import { useMemo, useState, type FormEvent } from 'react'
import { mergeCode, parseMergeInput, traceMergeSort, type MergeFrame, type SortCall } from './mergeSort'
import { downloadReceipt } from '../studio/receipt'
import './merge-sort.css'

const examples = [
  { name:'Mixed scores', values:[7,2,5,3,8,1] },
  { name:'Repeated scores', values:[4,2,4,1] },
  { name:'Reverse order', values:[6,5,4,3,2,1] },
]

function Values({items,front,moved}:{items:MergeFrame['input'];front?:boolean;moved?:MergeFrame['moved']}) {
  return items.length ? <ol className="merge-values">{items.map(({value,originalIndex},index)=>
    <li key={originalIndex} data-front={front&&index===0} data-moved={moved?.some(item=>item.originalIndex===originalIndex)}>
      <b>{value}</b><small>item {originalIndex+1}</small>
    </li>)}</ol> : <span className="merge-empty">Empty</span>
}

function CallTree({path,calls,current,visited,reveal}:{path:string;calls:Record<string,SortCall>;current:string;visited:Set<string>;reveal:(path:string)=>void}) {
  const call = calls[path]
  const available = visited.has(path)
  return <li><button aria-current={path===current?'step':undefined} disabled={!available} onClick={()=>reveal(path)}>
    {call.input.map(item=>item.value).join(', ')}<small>{path==='root'?'Whole array':path.endsWith('L')?'Left half':'Right half'}</small>
  </button>
  {available&&call.left&&call.right&&<ul>
    <CallTree path={call.left} calls={calls} current={current} visited={visited} reveal={reveal}/>
    <CallTree path={call.right} calls={calls} current={current} visited={visited} reveal={reveal}/>
  </ul>}</li>
}

export default function MergeSortLab({ initialArray, initialFrame }: { initialArray?: string; initialFrame?: string } = {}) {
  const initialValues = (initialArray && parseMergeInput(initialArray)) || examples[0].values
  const initialPosition = Math.max(0, Math.min(traceMergeSort(initialValues).frames.length - 1, Number(initialFrame) || 0))
  const [values,setValues] = useState(initialValues)
  const [draft,setDraft] = useState(initialValues.join(', '))
  const [error,setError] = useState('')
  const [position,setPosition] = useState(initialPosition)
  const [furthest,setFurthest] = useState(initialPosition)
  const [predictions,setPredictions] = useState<Record<number, boolean>>({})
  const [copyStatus,setCopyStatus] = useState('')
  const {frames,calls} = useMemo(()=>traceMergeSort(values),[values])
  const frame = frames[position]
  const comparing = frame.line===9
  const visited = new Set(frames.slice(0,furthest+1).map(step=>step.path))
  function load(next:number[]) {
    setValues(next)
    setDraft(next.join(', '))
    setError('')
    setPosition(0)
    setFurthest(0)
    setPredictions({})
    setCopyStatus('')
  }
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = parseMergeInput(draft)
    if(next)load(next)
    else setError('Enter 2–12 integers from −999 to 999, separated by commas.')
  }
  function advance(index:number) {
    setPosition(index)
    setFurthest(previous=>Math.max(previous,index))
  }
  const results = Object.entries(predictions).sort((a,b)=>Number(a[0])-Number(b[0])).map(([,right])=>right)
  const receipt = `Merge-sort predictions · StackUnfold\n${results.map(right=>right?'🟩':'⬛').join('')}\n${results.filter(Boolean).length} of ${results.length} correct\n${new URL('#/playground/programming/merge-sort', location.href).href}`
  async function copy(text:string, label:string) { try { await navigator.clipboard.writeText(text); setCopyStatus(label) } catch { setCopyStatus('Could not copy the link.') } }
  const moment = new URL('#/playground/programming/merge-sort?' + new URLSearchParams({ array: values.join(','), frame: String(position), mode:'experiment' }), location.href).href
  function reveal(path:string) {
    setPosition(frames.findIndex(step=>step.path===path))
  }
  return <section className="merge-lab" aria-label="Merge Sort lab">
    <form onSubmit={submit} className="merge-setup">
      <label htmlFor="merge-input">Scores to sort</label>
      <div><input id="merge-input" value={draft} maxLength={100} onChange={event=>setDraft(event.target.value)}
        aria-invalid={!!error} aria-describedby={error?'merge-error':'merge-input-help'}/>
      <button className="primary">Load array</button></div>
      <small id="merge-input-help">Enter 2–12 integers separated by commas.</small>
      {error&&<p id="merge-error" role="alert">{error}</p>}
      <div className="merge-examples" aria-label="Example arrays">
        {examples.map(example=><button type="button" key={example.name} onClick={()=>load(example.values)}>{example.name}</button>)}
      </div>
    </form>
    <div className="merge-playback">
      <button disabled={position===0} onClick={()=>setPosition(0)}>Start over</button>
      <button disabled={position===0} onClick={()=>setPosition(position-1)}>Previous</button>
      <button className="primary" disabled={position===frames.length-1} onClick={()=>advance(position+1)}>Next operation</button>
      <label>Operation <select value={position} onChange={event=>advance(Number(event.target.value))}>
        {frames.map((step,index)=><option key={index} value={index}>{index+1}. {step.action}</option>)}
      </select></label>
    </div>
    <div className="merge-moment"><button type="button" onClick={()=>copy(moment,'Moment link copied.')}>↗ Copy link to this moment</button><span role="status">{copyStatus}</span></div>
    <div className="merge-status" aria-live="polite">
      <small>Operation {position+1} of {frames.length} · Line {frame.line}</small>
      <h3>{frame.action}</h3><p>{frame.detail}</p>
    </div>
    {comparing && <section className="merge-predict"><p>Before the next step</p><h4>Which side moves next?</h4><div>{(['left','right'] as const).map(side=><button key={side} disabled={predictions[position] !== undefined} onClick={() => setPredictions(old => ({...old,[position]:side === (frame.left[0].value <= frame.right[0].value ? 'left' : 'right')}))}>{side === 'left' ? 'Left' : 'Right'} · {side === 'left' ? frame.left[0].value : frame.right[0].value}</button>)}</div>{predictions[position] !== undefined && <p role="status">{predictions[position] ? 'You called it.' : 'Not quite — follow the next operation to see why.'}</p>}</section>}
    {position === frames.length - 1 && results.length > 0 && <section className="merge-receipt"><small>PREDICTION RECEIPT</small><h3>You called {results.filter(Boolean).length} of {results.length} comparisons.</h3><p>{results.map(v=>v?'🟩':'⬛').join('')}</p><div className="receipt-actions"><button onClick={()=>copy(receipt,'Prediction receipt copied.')}>Copy spoiler-free receipt ↗</button><button onClick={()=>downloadReceipt('Merge-sort predictions.', `${results.filter(Boolean).length} of ${results.length} correct`, results, 'stackunfold-predictions.png')}>Download receipt ↓</button></div></section>}
    <div className="merge-work" key={position}>
      <section><h4>This call’s input</h4><Values items={frame.input}/></section>
      {[3,4,5,6,9,10,12,15].includes(frame.line)&&<div className="merge-halves">
        <section><h4>{frame.line<6?'Left half':'Left remaining'}</h4><Values items={frame.left} front={comparing}/></section>
        <section><h4>{frame.line<6?'Right half':'Right remaining'}</h4><Values items={frame.right} front={comparing}/></section>
      </div>}
      {(frame.line>=6||frame.line===2)&&<section><h4>Output from this call</h4><Values items={frame.output} moved={frame.moved}/></section>}
    </div>
    <div className="merge-inspect">
      <section><h3>JavaScript</h3><ol className="merge-code">
        {mergeCode.map((line,index)=><li key={index} aria-current={index+1===frame.line?'step':undefined}><code>{line}</code></li>)}
      </ol></section>
      <section><h3>Calls so far</h3><p>Select a visited call to return to its first operation. Item numbers refer to positions in the original input.</p>
        <ul className="merge-tree"><CallTree path="root" calls={calls} current={frame.path} visited={visited} reveal={reveal}/></ul>
      </section>
    </div>
  </section>
}
