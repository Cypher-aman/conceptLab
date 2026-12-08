import { useEffect, useRef, useState } from 'react'

const layers = [
  { label: 'Browser', title: 'You press Enter.', detail: 'The browser builds a request. Nothing has left your device yet.', example: <>GET /hello HTTP/1.1<br />Host: <em>stackunfold.com</em><br />Accept: text/html</> },
  { label: 'DNS', title: 'A name becomes an address.', detail: 'A DNS lookup finds the address the browser needs to reach the server.', example: <>stackunfold.com<br />→ asks a resolver<br />→ <em>203.0.113.42</em></> },
  { label: 'Transport', title: 'Two machines shake hands.', detail: 'TCP sets up a connection so the endpoints can detect lost data and retransmit it.', example: <><span className="pk">SYN</span> you → server<br /><span className="pk">SYN-ACK</span> server → you<br /><span className="pk">ACK</span> you → server</> },
  { label: 'Security', title: 'The request gets locked.', detail: 'TLS encrypts the request before the browser sends it.', example: <>GET /hello …<br />↓ encrypted<br /><em>9f3a·c71e·04bd·e2a8</em></> },
  { label: 'Network', title: 'It hops across the planet.', detail: 'Each router reads the destination address and forwards the packet.', example: <>you → <em>router</em> → <em>router</em> → server<br />ttl 64 → 63 → 62 → 61</> },
  { label: 'Physical', title: 'It becomes light and voltage.', detail: 'At the bottom, everything is bits: electrical signals on copper or pulses of light in fibre.', example: <em>01000111 01000101<br />01010100 00100000</em> },
]

export function RequestJourney() {
  const panel = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  useEffect(() => {
    const journey = panel.current
    if (!journey) return
    let frame: number | undefined
    const update = () => {
      frame = undefined
      const bounds = journey.getBoundingClientRect()
      const distance = Math.max(1, bounds.height - innerHeight)
      const position = Math.max(0, -bounds.top / distance)
      setActive(Math.min(layers.length - 1, Math.floor(position * layers.length)))
    }
    const schedule = () => {
      if (frame === undefined) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  return (
    <div id="desc" ref={panel}>
      <div className="pin">
        <h2>One request. Six layers.</h2>
        {layers.map(({ label, title, detail, example }, index) => (
          <div className={`slab ${active === index ? 'on' : index < active ? 'past' : ''}`} key={label}>
            <div className="head"><span className="dot" />{label}<em className="mono">layer {index + 1} of {layers.length}</em></div>
            <div className="bd" aria-hidden={active !== index}>
              <div><div className="in"><div><h3>{title}</h3><p>{detail}</p></div><div className="box mono">{example}</div></div></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
