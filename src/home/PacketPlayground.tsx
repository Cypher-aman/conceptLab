import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { DemoWindow } from './DemoWindow'

const message = [...'Understanding beats memorising.']
type PacketStatus = 'waiting' | 'delivered' | 'retried' | 'lost'
type Flight = { index: number; retry: boolean; duration: number; end: number; height: number }
const emptyMessage = (): PacketStatus[] => message.map(() => 'waiting')

export function PacketPlayground() {
  const [loss, setLoss] = useState(25)
  const [latency, setLatency] = useState(120)
  const [retransmit, setRetransmit] = useState(false)
  const [packets, setPackets] = useState(emptyMessage)
  const [flights, setFlights] = useState<Flight[]>([])
  const [result, setResult] = useState('')
  const timers = useRef(new Set<number>())

  function clearTimers() {
    timers.current.forEach(timer => window.clearTimeout(timer))
    timers.current.clear()
  }
  useEffect(() => clearTimers, [])

  function send() {
    clearTimers()
    setPackets(emptyMessage())
    setFlights([])
    setResult('Sending…')
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    const started = performance.now()
    let remaining = message.length
    let lost = 0

    function later(callback: () => void, delay: number) {
      const timer = window.setTimeout(() => {
        timers.current.delete(timer)
        callback()
      }, delay)
      timers.current.add(timer)
    }
    function launch(index: number, retry = false) {
      const dropped = Math.random() * 100 < loss
      const fraction = dropped ? 0.3 + Math.random() * 0.4 : 1
      const duration = (500 + latency * 5) * fraction
      if (!reduceMotion) setFlights(active => [...active, {
        index, retry, duration, end: fraction * 96, height: Math.random() * 70,
      }])
      later(() => {
        setFlights(active => active.filter(flight => flight.index !== index))
        if (dropped && retransmit) {
          later(() => launch(index, true), 300)
          return
        }
        const status = dropped ? 'lost' : retry ? 'retried' : 'delivered'
        setPackets(previous => previous.map((old, position) => position === index ? status : old))
        if (dropped) lost++
        if (--remaining === 0) setResult(lost
          ? `${lost} lost for good. Try retransmit.`
          : `All ${message.length} arrived in ${((performance.now() - started) / 1000).toFixed(1)} s.`)
      }, duration)
    }
    message.forEach((_, index) => later(() => launch(index), index * (reduceMotion ? 30 : 95)))
  }

  return (
    <section id="play" className="home-feature" aria-labelledby="play-heading">
      <div className="wrap feature-layout">
        <header className="feature-heading"><p className="eyebrow">The Playground</p><h2 id="play-heading">Will it arrive?</h2><p className="sub">Send a message across a bad network. Change the loss or latency and see which letters make it through.</p></header>
        <div className="feature-demo">
          <DemoWindow title="Playground · Packet lab">
            <div className="tr" aria-hidden="true">
              {flights.map(({ index, retry, duration, end, height }) => <b key={index} className={retry ? 'r' : ''}
                style={{ '--flight-end': end + '%', top: height + '%', animationDuration: duration + 'ms' } as CSSProperties}>{message[index]}</b>)}
            </div>
            <div className="msg" aria-hidden="true">
              {packets.map((status, index) => <span key={index}
                className={status === 'delivered' ? 'got' : status === 'retried' ? 're got' : status === 'lost' ? 'x' : ''}>
                {status === 'lost' ? '▯' : message[index] === ' ' ? '\u00a0' : message[index]}
              </span>)}
            </div>
            <div className="knobs">
              <label>Packet loss <output>{loss}%</output><input type="range" min="0" max="70" value={loss} onChange={event => setLoss(Number(event.target.value))} /></label>
              <label>Latency <output>{latency} ms</output><input type="range" min="10" max="500" value={latency} onChange={event => setLatency(Number(event.target.value))} /></label>
            </div>
            <div className="ctl">
              <button className="btn" type="button" onClick={send}>Send message</button>
              <button className={`btn o ${retransmit ? 'on' : ''}`} type="button" aria-pressed={retransmit}
                onClick={() => setRetransmit(!retransmit)}>Retransmit: {retransmit ? 'on' : 'off'}</button>
              <span className="vd" role="status">{result}</span>
            </div>
          </DemoWindow>
          <p className="feature-caption">Next in the Playground: a sorting race, a cache simulator, a consensus arena.</p>
        </div>
      </div>
    </section>
  )
}
