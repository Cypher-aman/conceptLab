import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

const base = 0x1000
const address = (value: number) => '0x' + value.toString(16).toUpperCase().padStart(4, '0')

export default function ArrayMemory() {
  const reduceMotion = useReducedMotion()
  const [write, setWrite] = useState(0)
  const [input, setInput] = useState('42, -7, 256, 19')
  const [size, setSize] = useState(2)
  const [values, setValues] = useState([42, -7, 256, 19])
  const [selected, setSelected] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const [error, setError] = useState('')
  const index = hover ?? selected
  const start = base + index * size
  const bytes = (value: number) => {
    const view = new DataView(new ArrayBuffer(4))
    view.setInt32(0, value, true)
    return Array.from({ length: size }, (_, i) => view.getUint8(i).toString(16).toUpperCase().padStart(2, '0'))
  }

  return <div className="scene">
    <form className="scene-controls" onSubmit={event => {
      event.preventDefault()
      const entries = input.split(',').map(item => item.trim())
      const next = entries.map(Number)
      const limit = 2 ** (size * 8 - 1)
      if (next.length > 8 || entries.some(item => !/^-?\d+$/.test(item)) ||
        next.some(value => value < -limit || value >= limit)) {
        setError('Enter one to eight integers between ' + -limit + ' and ' + (limit - 1) + '.')
        return
      }
      setValues(next)
      setWrite(previous => previous + 1)
      setSelected(0)
      setHover(null)
      setError('')
    }}>
      <label>Array values<input value={input} onChange={event => setInput(event.target.value)} /></label>
      <label>Signed integer size<select value={size} onChange={event => {
        const width = Number(event.target.value)
        setSize(width)
        setValues(previous => previous.map(value => width === 1 ? (value << 24) >> 24 :
          width === 2 ? (value << 16) >> 16 : value))
        setError('')
      }}><option value={1}>1 byte</option><option value={2}>2 bytes</option><option value={4}>4 bytes</option></select></label>
      <button className="primary" type="submit">Write to memory</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <div className="scene-inspector"><strong>Try it</strong><p>Write new values, then select a cell to find its starting address.</p></div>
    <div className="memory" aria-label="Simulated memory map">
      {values.map((value, i) => <button key={i} type="button" className="memory-cell" data-active={index === i}
        aria-pressed={selected === i} onPointerEnter={event => { if (event.pointerType === 'mouse') setHover(i) }}
        onPointerLeave={() => setHover(null)} onClick={() => setSelected(i)}>
        <span>array[{i}] · {value}</span>
        <span className="memory-bytes">{bytes(value).map((byte, offset) =>
          <motion.span key={write + ':' + offset} initial={reduceMotion || !write ? false : { opacity: 0, y: -9 }}
            animate={{ opacity: 1, y: 0 }} transition={{ delay: reduceMotion ? 0 : (i * size + offset) * 0.025 }}><small>{address(base + i * size + offset)}</small><strong>{byte}</strong></motion.span>)}</span>
      </button>)}
    </div>
    <div className="scene-inspector"><strong>array[{index}] = {values[index]}</strong>
      <code>{address(base)} + {index} × {size} = {address(start)}</code>
      <p>Bytes {address(start)}–{address(start + size - 1)}. Little-endian order puts the least significant byte first.</p>
    </div>
  </div>
}
