import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { scaleLinear } from 'd3'
import { deliveryFrames } from './tcpModel'

export default function TcpLab() {
  const [drop, setDrop] = useState(true)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const dialog = useRef<HTMLDialogElement>(null)
  const reduceMotion = useReducedMotion()
  const frames = useMemo(() => deliveryFrames(drop), [drop])
  const last = frames.length - 1
  const frame = frames[step]
  useEffect(() => {
    if (!playing || step === last) return
    const timer = window.setTimeout(() => setStep(step + 1), 1100 / speed)
    return () => window.clearTimeout(timer)
  }, [last, playing, speed, step])

  const position = scaleLinear().domain([0, 1]).range([90, 510])
  const active = ['send', 'retry', 'ack', 'lost'].includes(frame.kind)
  const isAck = frame.kind === 'ack'
  const diagram = <svg className="packet-diagram" viewBox="0 0 600 150" role="img"
    aria-label={frame.message}>
    <path d="M90 78H510" stroke="currentColor" strokeOpacity=".25" strokeDasharray="6 7" />
    <rect x="28" y="48" width="122" height="60" rx="12" className="host" />
    <rect x="450" y="48" width="122" height="60" rx="12" className="host" />
    <text x="89" y="84" textAnchor="middle">Sender</text>
    <text x="511" y="84" textAnchor="middle">Receiver</text>
    {active && <motion.g key={step} initial={{ x: position(isAck ? 0.85 : 0.15) }}
      animate={{ x: position(frame.kind === 'lost' ? 0.5 : isAck ? 0.15 : 0.85) }}
      transition={{ duration: reduceMotion ? 0 : Math.min(0.56, 0.75 / speed) }}>
      <rect x="-43" y="14" width="86" height="30" rx="8" className={frame.kind === 'lost' ? 'lost' : 'packet'} />
      <text x="0" y="34" textAnchor="middle" className="packet-label">
        {isAck ? `ACK ${frame.ack}` : frame.kind === 'lost' ? 'Dropped' : `SEQ ${frame.sequence}`}
      </text>
    </motion.g>}
  </svg>
  function changeStep(next: number) {
    setPlaying(false)
    setStep(next)
  }
  function toggle() {
    if (step === last) setStep(0)
    setPlaying(step === last || !playing)
  }
  const lab = (expanded: boolean) => <>
    <div className="lab-heading"><div><span className="eyebrow">TRANSPORT LAYER</span><h3>TCP delivery lab</h3></div>
      <button onClick={() => expanded ? dialog.current?.close() : dialog.current?.showModal()}>
        {expanded ? 'Close' : 'Expand'}
      </button>
    </div>
    {diagram}
    <p className="lab-status" role="status">{frame.message}</p>
    <dl className="inspect"><div><dt>Next expected byte</dt><dd>{frame.ack}</dd></div>
      <div><dt>Out-of-order buffer</dt><dd>{frame.buffered.join(', ') || 'Empty'}</dd></div></dl>
    <div className="lab-controls">
      <button onClick={() => changeStep(0)}>Reset</button>
      <button disabled={step === 0} onClick={() => changeStep(step - 1)}>Previous</button>
      <button className="primary" onClick={toggle}>{step === last ? 'Replay' : playing ? 'Pause' : 'Play'}</button>
      <button disabled={step === last} onClick={() => changeStep(step + 1)}>Next</button>
      <label>Speed <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
        {[0.5, 1, 2].map(value => <option key={value} value={value}>{value}×</option>)}
      </select></label>
      <label><input type="checkbox" checked={drop} onChange={event => {
        setDrop(event.target.checked)
        changeStep(0)
      }} /> Drop middle segment</label>
    </div>
    <progress aria-label="Simulation step" max={last} value={step} />
    <small>Step {step + 1} of {frames.length} · Simplified delivery model</small>
  </>
  return <div className="panel lab">{lab(false)}
    <dialog ref={dialog} className="panel" aria-label="Expanded TCP delivery lab">{lab(true)}</dialog>
  </div>
}
