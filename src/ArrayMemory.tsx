import { useMemo, useState } from 'react'
import { readInteger, writeIntegers } from './arrayBuffer'
import { motion, useReducedMotion } from 'motion/react'

const base = 100

export default function ArrayMemory() {
  const [hex, setHex] = useState(false)
  const address = (v: number) =>
    hex ? '0x' + v.toString(16).toUpperCase() : String(v)
  const reduceMotion = useReducedMotion()
  const [write, setWrite] = useState(0)
  const [input, setInput] = useState('2, 5, 3, 4')
  const [draftSize, setDraftSize] = useState(2)
  const [size, setSize] = useState(2)
  const [values, setValues] = useState([2, 5, 3, 4])
  const [selected, setSelected] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [order, setOrder] = useState('little')
  const [guess, setGuess] = useState('')
  const [feedback, setFeedback] = useState('')
  const [line, setLine] = useState(0)
  const [traceStep, setTraceStep] = useState<number | null>(null)
  const index = traceStep === null ? hover ?? selected : selected
  const start = base + index * size
  const [reverseRead, setReverseRead] = useState(false)
  const littleEndian = order === 'little'
  const readLittleEndian = reverseRead ? !littleEndian : littleEndian
  const view = useMemo(() => writeIntegers(values,size,littleEndian), [values,size,littleEndian])
  const offset = index * size
  const result = readInteger(view,size,offset,readLittleEndian)
  const bytes = (element: number) => Array.from({ length: size }, (_, i) => {
    const byte = view.getUint8(element * size + i)
    return hex ? byte.toString(16).toUpperCase().padStart(2,'0') : String(byte)
  })


  return (
    <div className="experiment scene">
      <h2>Debug an array lookup</h2>
      <p>A game stores each player’s score in a fixed-width integer. Start with the third score, <code>array[2]</code>. Pick its cell and see which bytes the score reader uses. Try storing <code>258</code> in that cell to see why the read order matters.</p>
      <form
        className="scene-controls"
        onSubmit={(event) => {
          event.preventDefault()
          const entries = input.split(',').map((item) => item.trim())
          const next = entries.map(Number)
          const limit = 2 ** (draftSize * 8 - 1)
          if (
            next.length > 8 ||
            entries.some((item) => !/^-?\d+$/.test(item)) ||
            next.some((value) => value < -limit || value >= limit)
          ) {
            setError(
              'Enter one to eight integers between ' +
                -limit +
                ' and ' +
                (limit - 1) +
                '.',
            )
            return
          }
          setTraceStep(null)
          setFeedback('')
          setGuess('')
          setSize(draftSize)
          setValues(next)
          setWrite((previous) => previous + 1)
          setSelected(0)
          setHover(null)
          setError('')
        }}
      >
        <label>
          Array values
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
        </label>
        <label>
          Signed integer size
          <select
            value={draftSize}
            onChange={(event) => setDraftSize(Number(event.target.value))}
          >
            <option value={1}>1 byte</option>
            <option value={2}>2 bytes</option>
            <option value={4}>4 bytes</option>
          </select>
        </label>
        <button className="primary" type="submit">
          Write to memory
        </button>
      </form>
      <label className="parameter">
        Display format{' '}
        <select
          value={hex ? 'hex' : 'decimal'}
          onChange={(e) => {
            setHex(e.target.value === 'hex')
            setFeedback('')
          }}
        >
          <option value="decimal">Everyday numbers</option>
          <option value="hex">Hexadecimal (base 16)</option>
        </select>
      </label>
      <label className="parameter">
        Write byte order
        <select
          value={order}
          onChange={(event) => { setOrder(event.target.value); setTraceStep(null) }}
        >
          <option value="little">Little-endian</option>
          <option value="big">Big-endian</option>
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="scene-inspector">
        <strong>How does an index become a memory address?</strong>
        <p>
          Pick an array element to trace its path to RAM. Every element takes{' '}
          {size} {size === 1 ? 'byte' : 'bytes'}.
        </p>
        <div className="lab-controls" aria-label="Array elements">
          {values.map((value, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={selected === i}
              onClick={() => {
                setHover(null)
                setSelected(i)
                setTraceStep(null)
              }}
            >
              [{i}] = {value}
            </button>
          ))}
        </div>
        <motion.p
          key={index + ':' + size}
          initial={reduceMotion ? false : { opacity: 0.35, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          role="status"
        >
          Index {index} × {size} bytes = {index * size} bytes from{' '}
          {address(base)} → {address(start)}
        </motion.p>
        {write > 0 && (
          <p>
            Wrote {values.length} elements into {values.length * size}{' '}
            consecutive bytes.
          </p>
        )}
      </div>
      <p>
        Small labels give each space’s location. The larger number is stored
        inside.
      </p>
      <div className="memory" aria-label="Simulated memory map">
        {values.map((value, i) => (
          <button
            key={i}
            type="button"
            className="memory-cell"
            data-active={index === i}
            aria-pressed={selected === i}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') setHover(i)
            }}
            onPointerLeave={() => setHover(null)}
            onClick={() => { setSelected(i); setTraceStep(null) }}
          >
            <span>
              array[{i}] · {value}
            </span>
            <span className="memory-bytes">
              {bytes(i).map((byte, offset) => (
                <motion.span
                  key={write + ':' + offset}
                  initial={
                    reduceMotion || !write ? false : { opacity: 0, y: -9 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: reduceMotion ? 0 : (i * size + offset) * 0.025,
                  }}
                >
                  <small>{address(base + i * size + offset)}</small>
                  <strong>{byte}</strong>
                </motion.span>
              ))}
            </span>
          </button>
        ))}
      </div>
      <section className="memory-source">
        <header><small>Code inspector</small><h3>Read array[{index}]</h3><p>Select a line to see how the lookup works. The memory view uses a simulated base address of {address(base)}.</p></header>
        {[
          ['const offset = index * bytesPerElement;', index + ' × ' + size + ' = ' + index * size + ' bytes from the start.'],
          ['const address = base + offset;', address(base) + ' + ' + (index * size) + ' = ' + address(start) + ', the first byte of this element.'],
          ['const value = view.getInt' + (size * 8) + '(offset' + (size === 1 ? '' : ', ' + String(readLittleEndian)) + ');',
           'The DataView begins at the array. Reading ' + size + (size === 1 ? ' byte' : ' bytes') + ' at this offset gives ' + result + '.'],
        ].map(([code, explanation], i) => <div key={i}>
          <button aria-pressed={line === i} onClick={() => setLine(i)}><span>{i + 1}</span><code>{code}</code></button>
          {line === i && <p role="status">{explanation}</p>}
        </div>)}
      </section>
      <section className="memory-trace">
        <h3>Step through the score reader</h3>
        <p>The buffer holds {view.byteLength} actual bytes. Its address labels start at 100 for teaching. The reader uses byte offsets from the beginning of the buffer.</p>
        <label><input type="checkbox" checked={reverseRead} onChange={e=>{setReverseRead(e.target.checked);setTraceStep(null)}}/> Read in the opposite byte order</label>
        <div className="trace-controls">
          <button className="primary" onClick={()=>{
            const next = traceStep === null || traceStep === 3 ? 0 : traceStep + 1
            setTraceStep(next)
            setLine(next === 0 ? 0 : next-1)
          }}>
            {traceStep===null || traceStep===3 ? 'Start score lookup' : ['Call readScore','Read the bytes','Return to the caller'][traceStep]}
          </button>
        </div>
        {traceStep!==null && <div role="status">
          <p><b>Illustrated call stack, newest frame first</b></p>
          {traceStep===2 && <p><code>{'view.getInt'+size*8+'('+offset+(size===1?'':', '+readLittleEndian)+')'}</code> · decoded value {result}</p>}
          {traceStep>0 && traceStep<3 && <p><code>readScore({index})</code> · byte offset {offset}</p>}
          <p><code>showScore({index})</code> · {traceStep===3 ? 'received '+result : 'waiting for the score'}</p>
        </div>}
      </section>
      <form
        className="address-test"
        onSubmit={(event) => {
          event.preventDefault()
          const offset = (values.length - 1) * size
          const predicted = /^(?:0x[0-9a-f]+|[0-9]+)$/i.test(guess.trim())
            ? Number(guess.trim())
            : NaN
          setFeedback(
            predicted === base + offset
              ? 'Correct. ' +
                  address(base + offset) +
                  ' starts the last element.'
              : 'Start at ' +
                  address(base) +
                  ' and skip ' +
                  (values.length - 1) +
                  ' elements of ' +
                  size +
                  ' bytes. The answer is ' +
                  address(base + offset) +
                  '.',
          )
        }}
      >
        <label>
          Predict the starting address of the final element
          <input
            required
            placeholder={hex ? '0x…' : 'Location number'}
            value={guess}
            onChange={(event) => {
              setGuess(event.target.value)
              setFeedback('')
            }}
          />
        </label>
        <button>Check address</button>
        <p role="status">{feedback}</p>
      </form>
    </div>
  )
}
