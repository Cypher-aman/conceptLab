import { useState } from 'react'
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
  const index = hover ?? selected
  const start = base + index * size
  const bytes = (value: number) => {
    const view = new DataView(new ArrayBuffer(4))
    view.setInt32(0, value, true)
    const octets = Array.from({ length: size }, (_, i) =>
      hex
        ? view.getUint8(i).toString(16).toUpperCase().padStart(2, '0')
        : String(view.getUint8(i)),
    )
    return order === 'little' ? octets : octets.reverse()
  }

  return (
    <div className="experiment scene">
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
        Number labels{' '}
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
        Byte order
        <select
          value={order}
          onChange={(event) => setOrder(event.target.value)}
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
            onClick={() => setSelected(i)}
          >
            <span>
              array[{i}] · {value}
            </span>
            <span className="memory-bytes">
              {bytes(value).map((byte, offset) => (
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
          ['const value = view.getInt' + (size * 8) + '(offset' + (size === 1 ? '' : ', ' + String(order === 'little')) + ');',
           'The DataView begins at the array. Reading ' + size + (size === 1 ? ' byte' : ' bytes') + ' at this offset gives ' + values[index] + '.'],
        ].map(([code, explanation], i) => <div key={i}>
          <button aria-pressed={line === i} onClick={() => setLine(i)}><span>{i + 1}</span><code>{code}</code></button>
          {line === i && <p role="status">{explanation}</p>}
        </div>)}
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
