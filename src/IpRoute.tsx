import { useEffect, useState } from 'react'

const stages = [
  'Application',
  'TCP segment',
  'IP packet',
  'Ethernet frame',
  'On the link',
  'Router',
  'Destination',
  'Server app',
]
const captions = [
  'The client writes the ASCII character H to an established connection. Its value is 72, or 0x48.',
  'TCP adds its header. Port 8080 identifies the server endpoint and sequence 501 identifies this payload byte.',
  'IPv4 wraps the TCP segment. The destination address identifies the server across the two links.',
  'The server is on another subnet. The client addresses this Ethernet frame to its local gateway.',
  'The network interface transmits the frame as signals encoding bits. These eight bits represent the payload H. The headers travel too.',
  'The router removes the incoming Ethernet framing, consults its routing table, and decrements the IPv4 TTL.',
  'The server interface accepts the new frame. IPv4 protocol 6 selects TCP. The established connection identifies the receiving socket.',
  'Assuming earlier bytes are complete, the application can now read H. The TCP and IP headers are consumed by the operating system.',
]
const layers = ['Ethernet', 'IPv4', 'TCP', 'Data']
export default function IpRoute() {
  const [stage, setStage] = useState(0)
  const [ttl, setTtl] = useState(4)
  const [selected, setSelected] = useState('Data')
  const [prediction, setPrediction] = useState('')
  const [watch, setWatch] = useState(false)
  const [delay, setDelay] = useState(4200)
  const dropped = stage === 5 && ttl === 1
  const remaining = stage >= 5 ? ttl - 1 : ttl
  const visible =
    stage === 0 || stage === 7
      ? ['Data']
      : stage === 1
        ? layers.slice(2)
        : stage === 2 || dropped
          ? layers.slice(1)
          : layers
  const inspected = visible.includes(selected) ? selected : visible[0]
  const secondLink = stage >= 5 && !dropped
  const fields: Record<string, string> = {
    Ethernet: secondLink
      ? 'Router egress MAC → server MAC · EtherType 0x0800'
      : 'Client MAC → gateway MAC · EtherType 0x0800',
    IPv4: `192.0.2.10 → 198.51.100.20 · TTL ${remaining} · protocol 6`,
    TCP: 'Source port 49152 → destination port 8080 · SEQ 501 · payload 1 byte',
    Data: 'H · ASCII 72 · hexadecimal 48 · binary 01001000',
  }
  function move(next: number) {
    setStage(next)
    setSelected(
      next === 5
        ? 'IPv4'
        : next === 3 || next === 6
          ? 'Ethernet'
          : next === 2
            ? 'IPv4'
            : next === 1
              ? 'TCP'
              : 'Data',
    )
  }
  useEffect(() => {
    if (!watch || dropped || stage === 7) return
    const timer = window.setTimeout(() => {
      move(stage + 1)
      if (stage + 1 === 4 || stage + 1 === 5 || stage + 1 === 7) setWatch(false)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [watch, stage, dropped, delay])
  return (
    <div className="experiment">
      <label className="parameter">
        Initial IPv4 TTL
        <select
          value={ttl}
          onChange={(e) => {
            setWatch(false)
            setTtl(Number(e.target.value))
            move(0)
            setPrediction('')
          }}
        >
          <option value={4}>4 · ordinary journey</option>
          <option value={1}>1 · expires at the router</option>
        </select>
      </label>
      <div className="instrument">
        <div className="instrument-title">
          <span>One byte, two links</span>
          <code>{stage + 1} / 8</code>
        </div>
        <svg
          className="route-plate"
          viewBox="0 0 560 138"
          role="img"
          aria-label={
            'Current location: ' +
            (stage < 5
              ? 'client or first link'
              : stage === 5
                ? 'router'
                : 'server')
          }
        >
          <path
            d="M84 59H250 M311 59H477"
            fill="none"
            stroke="#8c9d88"
            strokeDasharray="4 5"
          />
          <g className={stage < 5 ? 'at-node' : ''}>
            <rect x="28" y="33" width="62" height="42" rx="3" />
            <path d="M59 75v9m-22 1h44" />
            <text x="60" y="110">
              Client
            </text>
          </g>
          <g className={stage === 5 ? 'at-node' : ''}>
            <rect x="245" y="41" width="70" height="32" rx="8" />
            <path d="M258 52h18l-4-4m27 14h-18l4 4" />
            <text x="280" y="110">
              Router
            </text>
          </g>
          <g className={stage >= 6 ? 'at-node' : ''}>
            <rect x="474" y="27" width="48" height="54" rx="4" />
            <path d="M480 43h36m-36 14h36m-36 14h36" />
            <text x="498" y="110">
              Server
            </text>
          </g>
          {stage === 4 && (
            <circle
              key="first"
              className="wire-byte outbound"
              cx="91"
              cy="59"
              r="6"
            />
          )}
          {stage === 6 && (
            <circle
              key="second"
              className="wire-byte inbound"
              cx="315"
              cy="59"
              r="6"
            />
          )}
        </svg>
        <div className="envelope" key={stage}>
          {visible.map((layer) => (
            <button
              key={layer}
              aria-pressed={inspected === layer}
              onClick={() => setSelected(layer)}
            >
              {layer === 'Data' ? (stage === 4 ? '01001000' : 'H') : layer}
            </button>
          ))}
        </div>
        <div className="field">
          <small>{inspected} inspector</small>
          <code>{fields[inspected]}</code>
        </div>
      </div>
      <div className="observation" aria-live="polite">
        <b>{dropped ? 'TTL expired' : stages[stage]}</b>
        <p>
          {captions[stage]}{' '}
          {stage === 5 &&
            (dropped
              ? 'TTL reaches zero. The router discards the packet and ordinarily sends ICMP Time Exceeded.'
              : 'A new frame uses the router’s outgoing MAC and the server’s MAC. The IPv4 header checksum is updated.')}
        </p>
        {stage === 5 && !dropped && prediction && (
          <p>
            {prediction === 'MAC'
              ? 'Correct. '
              : 'Look at the two address types. '}
            The destination IP stays 198.51.100.20 in this routed example
            without NAT.
          </p>
        )}
      </div>
      {stage === 5 && !dropped && (
        <div className="wire-compare">
          <h4>Compare the two captures</h4>
          <table>
            <thead>
              <tr>
                <th>Field</th>
                <th>Arrived at router</th>
                <th>Leaves router</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Ethernet destination', 'Gateway MAC', 'Server MAC'],
                ['IPv4 destination', '198.51.100.20', '198.51.100.20'],
                ['TTL', String(ttl), String(remaining)],
                ['Payload', '0x48', '0x48'],
              ].map(([name, before, after]) => (
                <tr key={name} data-changed={before !== after}>
                  <th>{name}</th>
                  <td>{before}</td>
                  <td>
                    {after}
                    {before !== after && <small>Changed</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {stage === 4 && ttl > 1 && (
        <fieldset>
          <legend>
            At the router, which destination address changes for the next link?
          </legend>
          <div className="choices">
            {['MAC', 'IP'].map((answer) => (
              <button
                key={answer}
                aria-pressed={prediction === answer}
                onClick={() => setPrediction(answer)}
              >
                {answer}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="controls">
        {stage < 7 && !dropped && (
          <button
            className="primary"
            onClick={() => {
              setWatch(false)
              move(stage + 1)
            }}
          >
            {
              [
                'Add TCP header',
                'Add IPv4 header',
                'Address the local frame',
                'Inspect the bits',
                'Process at router',
                'Receive at server',
                'Read the payload',
              ][stage]
            }{' '}
            →
          </button>
        )}
        {stage > 0 && (
          <button
            onClick={() => {
              setWatch(false)
              move(stage - 1)
            }}
          >
            Previous state
          </button>
        )}
        <button
          onClick={() => {
            setWatch(false)
            move(0)
            setPrediction('')
          }}
        >
          Restart
        </button>
      </div>
      {stage < 7 && !dropped && (
        <div className="watch">
          <button onClick={() => setWatch(!watch)}>
            {watch ? 'Pause walkthrough' : 'Watch this part'}
          </button>
          <label>
            Time per state{' '}
            <select
              value={delay}
              onChange={(e) => setDelay(Number(e.target.value))}
            >
              <option value={6500}>6.5 seconds</option>
              <option value={4200}>4.2 seconds</option>
              <option value={2000}>2 seconds</option>
            </select>
          </label>
        </div>
      )}
      <details>
        <summary>What this journey assumes</summary>
        <p>
          One IPv4 router connects two Ethernet networks. Neighbor addresses are
          known. An existing TCP connection carries one illustrative payload
          byte. Link padding, signaling details, TCP options and return traffic
          are omitted.
        </p>
      </details>
    </div>
  )
}
