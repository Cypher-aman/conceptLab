import { useState } from 'react'

export function ByteSwitches({ initial = 3 }: { initial?: number }) {
  const [value, setValue] = useState(initial)
  const weights = [128, 64, 32, 16, 8, 4, 2, 1]
  const sum = weights.filter((w) => (value & w) !== 0)
  return (
    <figure className="close-up">
      <figcaption>Build one byte from eight switches</figcaption>
      <p>
        Each switch is one bit. An on switch contributes the number above it.
        Tap one to change the stored value.
      </p>
      <div className="bit-bank">
        {weights.map((w) => (
          <button
            key={w}
            aria-label={'Toggle bit worth ' + w}
            aria-pressed={(value & w) !== 0}
            onClick={() => setValue(value ^ w)}
          >
            <small>{w}</small>
            <b>{(value & w) !== 0 ? '1' : '0'}</b>
            <span>{(value & w) !== 0 ? 'on' : 'off'}</span>
          </button>
        ))}
      </div>
      <output aria-live="polite">
        {sum.length ? sum.join(' + ') : 'No switches on'} = {value}
      </output>
      <button onClick={() => setValue(initial)}>Restore {initial}</button>
    </figure>
  )
}
export function Handshake() {
  const [n, setN] = useState(0)
  const titles = [
    'Client chooses 100',
    'Server confirms and chooses 500',
    'Client confirms 501',
  ]
  const notes = [
    'The client sends SYN, meaning “start a connection.” Its starting number is 100.',
    'The server sends SYN + ACK. It expects 101 from the client and announces its own starting number of 500.',
    'The client sends ACK 501. Each side now knows the number it should expect first in the other direction.',
  ]
  return (
    <figure className="close-up">
      <figcaption>Follow the three opening messages</figcaption>
      <svg viewBox="0 0 460 180" role="img" aria-label={notes[n]}>
        <g stroke="#9aab98" strokeDasharray="4 5">
          <path d="M78 35v138M382 35v138" />
        </g>
        <g fill="currentColor" fontSize="17" textAnchor="middle">
          <text x="78" y="23">
            Client
          </text>
          <text x="382" y="23">
            Server
          </text>
        </g>
        {['Start at 100', 'Expect 101 · start at 500', 'Expect 501']
          .slice(0, n + 1)
          .map((s, i) => (
            <g key={s} className="story-appear">
              <path
                d={
                  i === 1
                    ? 'M376 97H84l9-5m-9 5 9 5'
                    : `M84 ${54 + i * 43}H376l-9 -5m9 5 -9 5`
                }
                stroke={i === 1 ? '#64835c' : '#b75a32'}
                fill="none"
                strokeWidth="3"
              />
              <text
                x="230"
                y={47 + i * 43}
                textAnchor="middle"
                fill="currentColor"
                fontSize="15"
              >
                {s}
              </text>
            </g>
          ))}
      </svg>
      <p aria-live="polite">{notes[n]}</p>
      <button onClick={() => setN((n + 1) % 3)}>
        {n === 2 ? 'Start again' : titles[n + 1]}
      </button>
    </figure>
  )
}
export function ReadChunks() {
  const [n, setN] = useState(0)
  const chunks = ['', 'CA', 'CACT', 'CACTUS']
  return (
    <figure className="close-up">
      <figcaption>One message can take several reads</figcaption>
      <p>
        The length field says six letters are coming. In this example the socket
        provides two at a time.
      </p>
      <div className="read-letters">
        {'CACTUS'.split('').map((v, i) => (
          <b key={i} className={i < 2 * n ? 'arrived' : ''}>
            {i < 2 * n ? v : '·'}
          </b>
        ))}
      </div>
      <p role="status">
        {chunks[n].length} of 6 bytes available.{' '}
        {n === 3
          ? 'The complete message is ready.'
          : 'The reader still needs more bytes.'}
      </p>
      <button onClick={() => setN((n + 1) % 4)}>
        {n === 3 ? 'Start again' : 'Receive two more letters'}
      </button>
    </figure>
  )
}
