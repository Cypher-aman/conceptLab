import type { Journey } from './model'

function PacketPicture({ mark }: { mark: string }) {
  const tcp = mark !== 'letter' && mark !== 'read-letter'
  const ip = tcp && mark !== 'segment' && mark !== 'unpacket'
  const frame = mark === 'first-frame' || mark === 'next-frame'
  const next = mark === 'next-frame'
  return (
    <svg
      viewBox="0 0 560 240"
      className="trace-picture"
      role="img"
      aria-label={
        frame
          ? 'One Ethernet frame encloses an IP packet, a TCP segment and the byte H. Local destination: ' +
            (next ? 'server' : 'gateway')
          : ip
            ? 'The IP packet contains the TCP segment and H.'
            : tcp
              ? 'The TCP segment carries H.'
              : mark === 'read-letter' ? 'The server program reads H.' : 'A program writes the letter H.'
      }
    >
      {frame && (
        <g className="layer-in">
          <rect
            x="20"
            y="12"
            width="520"
            height="210"
            rx="12"
            fill="#deead5"
            stroke="#748c6d"
          />
          <text x="36" y="40">
            Ethernet frame · to {next ? 'server' : 'gateway'}
          </text>
        </g>
      )}
      {ip && (
        <g className="layer-in">
          <rect
            x="60"
            y="52"
            width="440"
            height="150"
            rx="10"
            fill="#d7e5ee"
            stroke="#718e9a"
          />
          <text x="76" y="81">
            IP packet · to server
          </text>
          <text x="477" y="81" textAnchor="end" className="figure-small">
            TTL {next || mark === 'router' || mark === 'unframe' ? 3 : 4}
          </text>
        </g>
      )}
      {tcp && (
        <g className="layer-in">
          <rect
            x="97"
            y="93"
            width="366"
            height="87"
            rx="8"
            fill="#f6cc9f"
            stroke="#b98152"
          />
          <text x="115" y="120">
            TCP segment · to port 8080
          </text>
        </g>
      )}
      <g>
        <rect
          x="225"
          y={tcp ? 130 : 83}
          width="108"
          height="40"
          rx="5"
          fill="#fffdf2"
          stroke="#8f9583"
        />
        <text x="279" y={tcp ? 156 : 110} textAnchor="middle">
          H · 1 byte
        </text>
      </g>
      {mark === 'router' && (
        <text x="280" y="227" textAnchor="middle" className="figure-small">
          First frame removed · TTL 4 → 3
        </text>
      )}
      {(mark === 'letter' || mark === 'read-letter') && (
        <text x="280" y="161" textAnchor="middle">
          {mark === 'letter' ? 'Application data' : 'Readable at the server'}
        </text>
      )}
    </svg>
  )
}
function ReaderPicture({ mark }: { mark: string }) {
  const complete = mark === 'complete' || mark === 'array'
  const initial = mark === 'transport'
  const letters = 'CACTUS'
  return (
    <svg
      viewBox="0 0 560 240"
      className="trace-picture"
      role="img"
      aria-label={
        initial
          ? 'Sender prepares a length of six and CACTUS.'
          : complete
            ? 'Six of six body bytes have arrived: CACTUS.'
            : 'Length is six; CA has arrived and four body bytes are outstanding.'
      }
    >
      <text x="29" y="37">
        {initial
          ? 'At the sender'
          : mark === 'array'
            ? 'Returned byte array'
            : 'At the message reader'}
      </text>
      <text x="28" y="75" className="figure-small">
        Length field
      </text>
      <text x="168" y="75" className="figure-small">
        Message body · one box per byte
      </text>
      <rect
        x="24"
        y="87"
        width="119"
        height="67"
        rx="7"
        fill={mark === 'prefix' ? '#ffc485' : '#e0e8d4'}
        stroke="#829778"
      />
      <text x="84" y="128" textAnchor="middle" className="figure-small">
        00 00 00 06
      </text>
      {letters.split('').map((letter, i) => {
        const present = initial || complete || i < 2
        return (
          <g key={i}>
            <rect
              x={167 + 61 * i}
              y="87"
              width="53"
              height="67"
              rx="6"
              fill={present ? '#f6cca1' : '#fffdf4'}
              stroke="#a6a992"
              strokeDasharray={present ? '' : '5 3'}
            />
            <text x={193 + 61 * i} y="130" textAnchor="middle">
              {present ? letter : '·'}
            </text>
          </g>
        )
      })}
      <text x="280" y="197" textAnchor="middle">
        {initial
          ? 'Four length bytes, then six data bytes'
          : complete
            ? '6 of 6 · ready for the caller'
            : '2 of 6 · waiting for CTUS'}
      </text>
    </svg>
  )
}
export default function JourneyPicture({
  kind,
  mark,
}: {
  kind: Journey['kind']
  mark: string
}) {
  return (
    <div className="trace-stage">
      {kind === 'packet' ? (
        <PacketPicture mark={mark} />
      ) : (
        <ReaderPicture mark={mark} />
      )}
    </div>
  )
}
