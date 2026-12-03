import { useState } from 'react'

const layers = [
  ['Application', 'Photo message', 'The chat app asks its peer to display your photo.', 'The chat app displays the delivered photo.'],
  ['Presentation', 'JPEG bytes', 'The encoder represents the picture as bytes in an agreed format.', 'The decoder turns the JPEG bytes back into pixels.'],
  ['Session', 'Chat A', 'The app associates this exchange with the open conversation.', 'The incoming exchange belongs to the same conversation.'],
  ['Transport', 'TCP byte range', 'TCP numbers bytes so the receiver can put arriving pieces in order.', 'TCP delivers the ordered bytes to the receiving application.'],
  ['Network', 'IP destination', 'The packet names the final device. A router uses this address to choose a next hop.', 'The destination recognizes its own IP address and passes the contents to TCP.'],
  ['Data link', 'Local frame', 'Ethernet wraps the packet for the next interface on this link.', 'The receiving interface removes this hop’s frame and passes up the IP packet.'],
  ['Physical', 'Wire signal', 'The interface encodes bits as a signal on the link.', 'The interface recovers bits from the incoming signal.'],
] as const

export default function OsiPlayground() {
  const [position, setPosition] = useState(0)
  const [direct, setDirect] = useState(false)
  const [budget, setBudget] = useState(2)
  const dropped = !direct && budget === 1 && position === 7
  const sending = position < 7
  const transit = position === 7
  const layer = transit ? 6 : sending ? position : 14 - position
  const [name, artifact, outgoing, incoming] = layers[layer]
  const from = sending ? 'Your laptop' : transit ? 'Router' : 'Maya’s laptop'
  return <section className="osi-bench">
    <header><small>OSI playground</small><h2>Send a photo to Maya</h2><p>Choose the path, then pass a photo down your laptop’s stack and back up Maya’s. Each layer has a different job.</p></header>
    <div className="osi-settings"><label>Path <select value={direct ? 'direct' : 'router'} onChange={e => {setDirect(e.target.value === 'direct');setPosition(0)}}>
      <option value="router">Through a router</option><option value="direct">Direct cable</option></select></label>
      <label>IP hop budget (TTL) <select value={budget} onChange={e => {setBudget(Number(e.target.value));setPosition(0)}}>
        {[1,2,4].map(n => <option key={n}>{n}</option>)}</select></label>
    </div>
    <div className="osi-grid">
      <div className="osi-stack">{layers.map(([label], i) => <button key={label} aria-pressed={!transit && layer === i}
        onClick={() => setPosition(sending || transit ? i : 14 - i)}><span>L{7-i}</span>{label}</button>)}</div>
      <div className="osi-work">
        <div className="osi-path" aria-label="Journey location">{(direct ? ['Your laptop','Maya’s laptop'] : ['Your laptop','Router','Maya’s laptop']).map(host => <b key={host} data-active={host===from}>{host}</b>)}</div>
        <div key={position} className="osi-specimen" role="status">
          <small>{transit ? 'Between the hosts' : from + ' · Layer ' + (7-layer)}</small>
          <div className="packet-cutaway" aria-label={'Representation: ' + artifact}>
            {transit || layer >= 5 ? <span className="wrap-label">Ethernet · next {direct || !sending ? 'Maya' : 'router'}</span> : null}
            {layer >= 4 && <span className="wrap-label ip-label">IP · to Maya · TTL {sending || direct ? budget : budget - 1}</span>}
            {layer >= 3 && <span className="wrap-label tcp-label">TCP · bytes 1–4</span>}
            <div className="photo-payload"><span className="photo-thumb" aria-hidden="true"/>{layer === 0 ? 'Photo message' : layer === 1 ? 'JPEG bytes' : 'JPEG · Chat A'}</div>
            {layer === 6 && !transit && <div className="wire-bits">Bit signal <span aria-hidden="true">▁▔▔▁▔▁▁▔</span></div>}
          </div>
          <h3>{dropped ? 'Hop budget exhausted' : transit ? 'A new frame for the next link' : name}</h3>
          <p>{dropped ? 'The router decrements TTL from 1 to 0 and drops the packet. Maya receives nothing. Raise the hop budget or connect the laptops directly and try again.' : transit ? 'The router opens the incoming frame, decreases TTL, and forwards the packet in a new frame addressed to Maya’s interface.' : direct && sending && layer === 5 ? 'Both laptops share a cable. The frame names Maya’s interface as the next local recipient.' : sending ? outgoing : incoming}</p>
        </div>
        <div className="trace-controls"><button disabled={position === 0} onClick={() => setPosition(direct && position === 8 ? 6 : position - 1)}>Back</button>
          <button className="primary" onClick={() => setPosition(position === 14 || dropped ? 0 : direct && position === 6 ? 8 : position + 1)}>
            {dropped ? 'Start again' : position === 14 ? 'Send another photo' : position === 6 ? (direct ? 'Cross the cable →' : 'Cross the router →') : position === 7 ? 'Receive the signal →' : sending ? 'Pass down a layer ↓' : 'Pass up a layer ↑'}</button></div>
      </div>
    </div>
    <details className="bench-help"><summary>How this maps to real networks</summary><p>This example assumes Ethernet and a TCP connection. A forwarding router spends one unit of the IP hop budget. A direct link spends none. The seven layers describe jobs. In an internet application, the upper three jobs can live together in the same software.</p></details>
  </section>
}
