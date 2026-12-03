import type { TraceEvent } from './TracePlayer'
import { readInteger, writeIntegers } from '../arrayBuffer'

const values = [258, 772]
const code = [
  'const view = new DataView(new ArrayBuffer(4))',
  'view.setInt16(0, 258, littleEndian)',
  'view.setInt16(2, 772, littleEndian)',
  'const second = view.getInt16(2, littleEndian)',
  'const reversed = view.getInt16(2, !littleEndian)',
]

const operations = [
  { id:'allocate', label:'Reserve four bytes', detail:'The buffer reserves four bytes, numbered from 0. A 16-bit integer uses two bytes, so two integers fit.', writes:0 },
  { id:'write-first', label:'Write the first integer', detail:'Element 0 starts at byte offset 0. Writing 258 changes offsets 0 and 1. Byte order decides which of those two slots holds the higher-value byte.', writes:1, offset:0 },
  { id:'write-second', label:'Write the second integer', detail:'Element 1 starts at offset 2 because the first element occupies two bytes. This write changes offsets 2 and 3 and leaves the first element intact.', writes:2, offset:2 },
  { id:'read-second', label:'Read element 1', detail:'Compute the starting byte as index 1 × 2 bytes per element. Read the next two bytes using the same order as the write.', writes:2, offset:2 },
  { id:'read-reversed', label:'Read the same bytes in reverse order', detail:'The bytes in memory stay in the same positions. Changing the byte order changes which byte contributes the high part of the number.', writes:2, offset:2 },
]

export function memoryFrames(littleEndian:boolean) {
  return operations.map((operation,index)=>{
    const view=writeIntegers(values.map((value,i)=>i<operation.writes?value:0),2,littleEndian)
    const bytes=Array.from({length:view.byteLength},(_,offset)=>view.getUint8(offset))
    const reading=index>=3
    const result=reading?readInteger(view,2,2,index===4?!littleEndian:littleEndian):undefined
    const byteOrder=littleEndian?'Little-endian (low byte first)':'Big-endian (high byte first)'
    const fields='Write order: '+byteOrder+(operation.offset===undefined?'':'\nTouched offsets: '+operation.offset+' and '+(operation.offset+1))+
      (result===undefined?'':'\nReturned value: '+result)
    const event:TraceEvent={id:operation.id,from:0,to:0,label:operation.label,detail:operation.detail,fields}
    return {bytes,event,offset:operation.offset,result}
  })
}

export function MemoryFrame({frames,position}:{frames:ReturnType<typeof memoryFrames>;position:number}) {
  const frame=frames[position]
  if(!frame)return null
  return <div className="memory-trace-frame">
    <h4>Four bytes in the buffer</h4>
    <p>Offsets count from the start. The highlighted cells are the ones used by this line.</p>
    <div className="memory-trace-bytes">{[0,2].map((start,index)=><div key={start}>
      <b>Element {index}</b><div>{frame.bytes.slice(start,start+2).map((byte,i)=><span key={i}
        data-touched={frame.offset===start}><small>Offset {start+i}</small><code>{byte}</code></span>)}</div>
    </div>)}</div>
    <h4>JavaScript</h4>
    <ol className="memory-trace-code">{code.map((line,i)=><li key={line}
      aria-current={i===position?'step':undefined}><code>{line}</code></li>)}</ol>
    {frame.result!==undefined&&<p>Value read <output>{frame.result}</output></p>}
  </div>
}
