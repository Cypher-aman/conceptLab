import type { ReactNode, KeyboardEvent } from 'react'
import type { Topic } from './lessons'

const ink = '#273d37',
  orange = '#bb512e',
  pale = '#f8d39c',
  green = '#d6e6cf',
  paper = '#fffdf5'
function Text({
  x,
  y,
  children,
  size = 18,
  anchor = 'middle',
  strong = false,
  color = ink,
}: {
  x: number
  y: number
  children: ReactNode
  size?: number
  anchor?: 'start' | 'middle' | 'end'
  strong?: boolean
  color?: string
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fill={color}
      fontFamily="system-ui, sans-serif"
      fontWeight={strong ? 700 : 500}
      fontSize={size}
    >
      {children}
    </text>
  )
}
function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg
      viewBox="0 0 530 245"
      className="story-picture"
      role="group"
      aria-label={label}
    >
      {children}
    </svg>
  )
}
function Bracket({
  x,
  y,
  w,
  label,
}: {
  x: number
  y: number
  w: number
  label: string
}) {
  return (
    <g>
      <path
        d={`M${x} ${y}v8h${w}v-8`}
        stroke={orange}
        strokeWidth="2.5"
        fill="none"
      />
      <Text x={x + w / 2} y={y + 29} size={16} color={orange} strong>
        {label}
      </Text>
    </g>
  )
}
const scores = [2, 5, 3, 4]
const pins = [
  [0, 0],
  [-10, -10],
  [10, 10],
  [10, -10],
  [-10, 10],
]
function ScoreCard({
  value,
  x,
  y,
  focus,
  index,
}: {
  value: number
  x: number
  y: number
  focus: boolean
  index?: number
}) {
  const points =
    value === 2
      ? [1, 2]
      : value === 3
        ? [1, 0, 2]
        : value === 4
          ? [1, 2, 3, 4]
          : [0, 1, 2, 3, 4]
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x="-36"
        y="-32"
        width="72"
        height="64"
        rx="9"
        fill="#dccfb6"
        transform="translate(0 4)"
      />
      <rect
        x="-36"
        y="-32"
        width="72"
        height="64"
        rx="9"
        fill={focus ? pale : paper}
        stroke={focus ? orange : '#9ca89a'}
        strokeWidth={focus ? 3 : 1.5}
      />
      {points.map((p) => (
        <circle
          key={p}
          cx={pins[p][0]}
          cy={pins[p][1]}
          r="4.6"
          fill={focus ? orange : ink}
        />
      ))}
      {index !== undefined && (
        <Text x={0} y={57} size={16}>
          index {index}
        </Text>
      )}
    </g>
  )
}

type SceneProps = {
  step: number
  on: boolean
  choose?: (value: number) => void
}
function pickProps(choose: SceneProps['choose'], index: number, label: string) {
  if (!choose) return {}
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    className: 'picture-choice',
    onClick: () => choose(index),
    onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        choose(index)
      }
    },
  }
}

export function ArrayPicture({ step, on, choose }: SceneProps) {
  const label =
    step < 2
      ? 'Four scorecards containing two, five, three, and four dots.'
      : 'Four equal pairs of byte spaces. The third score occupies the fifth and sixth spaces.'
  if (step < 2)
    return (
      <Frame label={label}>
        <Text x={265} y={43} strong>
          {step === 0
            ? 'One turn, one scorecard'
            : 'Start counting at the first card'}
        </Text>
        {scores.map((score, i) => (
          <g
            key={i}
            {...pickProps(
              choose,
              i,
              ['First', 'Second', 'Third', 'Fourth'][i] + ' scorecard',
            )}
          >
            <ScoreCard
              value={score}
              x={85 + i * 120}
              y={113}
              focus={on && i === 2}
              index={step === 1 && on ? i : undefined}
            />
          </g>
        ))}
        {step === 0 && (
          <g className={on ? 'story-appear' : ''}>
            <Text x={265} y={201} color={orange} strong>
              {on
                ? 'Third card  →  3 points'
                : 'Which card belongs to the third player?'}
            </Text>
          </g>
        )}
        {step === 1 && (
          <g>
            <path
              d="M85 180H325"
              stroke="#a4afa1"
              strokeWidth="2"
              strokeDasharray="4 5"
            />
            <circle
              className={on ? 'walk-to-third' : ''}
              cx={on ? 325 : 85}
              cy="180"
              r="8"
              fill={orange}
            />
            <Text x={265} y={223}>
              {on
                ? 'First → second → third = two moves'
                : 'You are here: zero moves from the start'}
            </Text>
          </g>
        )}
      </Frame>
    )
  const hex = step === 5 && on
  const displayAddress = (v: number) =>
    hex ? '0x' + v.toString(16).toUpperCase() : String(v)
  const showAddresses = step >= 3
  return (
    <Frame label={label}>
      <Text x={265} y={31} strong>
        {step === 2
          ? 'Same width for every score'
          : step === 3
            ? 'Count spaces from the start'
            : step === 4
              ? 'A location and its contents'
              : 'Two ways to write the same number'}
      </Text>
      {scores.map((v, i) => {
        const x = 28 + i * 119
        const selected = i === 2 && (step >= 4 || (step === 3 && on))
        const split = step !== 2 || on
        return (
          <g key={i}>
            <Text x={x + 54} y={72} size={16} color={selected ? orange : ink}>
              Score {v}
            </Text>
            <rect
              x={x}
              y={85}
              width={109}
              height={63}
              fill={selected ? pale : i < 2 && step === 3 && on ? green : paper}
              stroke={selected ? orange : '#87998a'}
              strokeWidth="2"
              rx="6"
            />
            {split && (
              <path
                className="divider-in"
                d={`M${x + 55} 87v59`}
                stroke="#819083"
                strokeWidth="2"
              />
            )}
            {step === 2 && on && (
              <>
                <Text x={x + 27} y={123} size={14}>
                  byte
                </Text>
                <Text x={x + 81} y={123} size={14}>
                  byte
                </Text>
              </>
            )}
            {step >= 4 && i === 2 && (on || step === 5) && (
              <g className="story-appear">
                <Text x={x + 27} y={124} strong>
                  {hex ? '03' : '3'}
                </Text>
                <Text x={x + 81} y={124} strong>
                  {hex ? '00' : '0'}
                </Text>
              </g>
            )}
            {showAddresses &&
              [0, 1].map((offset) => (
                <Text
                  key={offset}
                  x={x + 27 + 54 * offset}
                  y={169}
                  size={14}
                  color={selected ? orange : ink}
                >
                  {displayAddress(100 + i * 2 + offset)}
                </Text>
              ))}
          </g>
        )
      })}
      {step === 2 && (
        <Bracket x={28} y={157} w={109} label={on ? '2 bytes' : '1 score'} />
      )}
      {step === 3 &&
        (on ? (
          <Bracket x={28} y={182} w={228} label="4 bytes skipped" />
        ) : (
          <Text x={266} y={208}>
            Each number is the location of one byte.
          </Text>
        ))}
      {step >= 4 && (
        <Text x={265} y={217} size={17}>
          {step === 4
            ? 'Inside the boxes: contents. Under the boxes: locations.'
            : hex
              ? 'Decimal 104 = hex 0x68. The 00 inside stores zero.'
              : 'Decimal labels: 104 and 105.'}
        </Text>
      )}
    </Frame>
  )
}
function Computer({
  x,
  server = false,
  lit = false,
}: {
  x: number
  server?: boolean
  lit?: boolean
}) {
  const color = lit ? pale : green
  return (
    <g
      transform={`translate(${x} 0)`}
      stroke={ink}
      strokeWidth="2.5"
      fill={color}
    >
      {server ? (
        <>
          <rect x="-22" y="64" width="44" height="55" rx="5" />
          {[77, 92, 107].map((y) => (
            <g key={y}>
              <path d={`M-16 ${y}h21`} />
              <circle cx="13" cy={y} r="2" />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x="-33" y="71" width="66" height="43" rx="4" />
          <path d="M-40 120h80l-6 6h-68Z" />
        </>
      )}
    </g>
  )
}
function Envelope({ x, y, tag }: { x: number; y: number; tag: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x="-38"
        y="-21"
        width="76"
        height="42"
        rx="3"
        fill={pale}
        stroke={ink}
        strokeWidth="2"
      />
      <path
        d="m-37 -19 37 23 37-23"
        fill="none"
        stroke={orange}
        strokeWidth="2"
      />
      <Text x={0} y={42} size={14}>
        {tag}
      </Text>
    </g>
  )
}
export function IpPicture({ step, on, choose }: SceneProps) {
  if (step === 0)
    return (
      <Frame
        label={
          on
            ? 'The letter H is 72 in ASCII, represented by the eight bits 01001000.'
            : 'A laptop has one letter H to send.'
        }
      >
        <Computer x={96} lit />
        <Text x={96} y={150}>
          Laptop
        </Text>
        <Text x={267} y={89} size={48} strong>
          H
        </Text>
        {on ? (
          <g className="story-appear">
            <Text x={267} y={119}>
              ASCII number 72
            </Text>
            {'01001000'.split('').map((v, i) => (
              <g key={i}>
                <rect
                  x={108 + i * 40}
                  y="155"
                  width="34"
                  height="37"
                  rx="5"
                  fill={v === '1' ? pale : paper}
                  stroke="#97a290"
                />
                <Text x={125 + i * 40} y={181} strong>
                  {v}
                </Text>
              </g>
            ))}
            <Text x={266} y={226} size={16}>
              8 bits = 1 byte
            </Text>
          </g>
        ) : (
          <Text x={269} y={165}>
            One letter to deliver
          </Text>
        )}
      </Frame>
    )
  if (step === 1 || step === 2) {
    const tcp = step === 2 || on
    const ip = step === 2 && on
    return (
      <Frame
        label={
          ip
            ? 'The IP wrapper contains the TCP wrapper, which contains H.'
            : tcp
              ? 'The TCP wrapper identifies a program and carries H.'
              : 'The message H.'
        }
      >
        {ip && (
          <g className="story-appear">
            <rect
              x="48"
              y="27"
              width="434"
              height="181"
              rx="13"
              fill={green}
              stroke={ink}
              strokeWidth="2"
            />
            <Text x={68} y={58} anchor="start" strong>
              IP · to the server
            </Text>
          </g>
        )}
        {tcp && (
          <g className={step === 1 ? 'story-appear' : ''}>
            <rect
              x="94"
              y="74"
              width="343"
              height="112"
              rx="9"
              fill={pale}
              stroke={ink}
              strokeWidth="2"
            />
            <Text x={113} y={104} anchor="start">
              TCP · to port 8080
            </Text>
          </g>
        )}
        <rect
          x="229"
          y="119"
          width="74"
          height="47"
          rx="5"
          fill={paper}
          stroke={ink}
          strokeWidth="2"
        />
        <Text x={266} y={151} size={29} strong>
          H
        </Text>
        <Text x={265} y={235} size={16}>
          {ip
            ? 'Computer address outside, program information inside'
            : tcp
              ? 'Program information travels with the message'
              : 'The message is still unwrapped'}
        </Text>
      </Frame>
    )
  }
  const at = step === 3 ? (on ? 1 : 0) : step === 4 ? (on ? 2 : 1) : 2
  return (
    <Frame
      label={
        'Laptop, router and server joined by two links. Current stop: ' +
        ['laptop', 'router', 'server'][at]
      }
    >
      <path
        d="M96 96H233 M295 96H435"
        stroke="#859485"
        strokeWidth="3"
        strokeDasharray="6 5"
      />
      <g {...pickProps(choose, 0, 'Laptop')}>
        <Computer x={65} lit={at === 0} />
      </g>
      <g
        {...pickProps(choose, 1, 'Router')}
        fill={at === 1 ? pale : green}
        stroke={ink}
        strokeWidth="2.5"
      >
        <rect x="230" y="83" width="68" height="27" rx="6" />
        <path d="M241 83V68m46 15V68" />
      </g>
      <g {...pickProps(choose, 2, 'Server')}>
        <Computer x={461} server lit={at === 2} />
      </g>
      {['Laptop', 'Router', 'Server'].map((s, i) => (
        <Text key={s} x={[65, 264, 461][i]} y={148} strong={at === i}>
          {s}
        </Text>
      ))}
      {step < 5 && (
        <g
          className={on ? 'mail-arrive' : ''}
          style={
            {
              '--travel': step === 3 ? '-190px' : '-197px',
            } as React.CSSProperties
          }
        >
          <Envelope x={[65, 264, 461][at]} y={48} tag="" />
        </g>
      )}
      {step === 5 &&
        (on ? (
          <g className="story-appear">
            <Text x={460} y={54} size={38} strong color={orange}>
              H
            </Text>
          </g>
        ) : (
          <Envelope x={461} y={43} tag="" />
        ))}
      <Text x={265} y={190} strong>
        {step === 5
          ? on
            ? 'The program reads H'
            : 'Frame for the server'
          : step === 4 && on
            ? 'New local destination: server'
            : 'Local destination: router'}
      </Text>
      <Text x={265} y={220} size={16}>
        {step === 5
          ? 'The original message survives both links.'
          : 'Final destination inside the packet: server'}
      </Text>
    </Frame>
  )
}
export function TcpPicture({ step, on, choose }: SceneProps) {
  const words = ['CA', 'CT', 'US']
  const visibleNumbers = step > 1 || (step === 1 && on)
  const received =
    step === 4
      ? on
        ? [0, 1, 2]
        : [0, 2]
      : step === 3
        ? on
          ? [0, 2]
          : [0]
        : step === 2 && on
          ? [0]
          : []
  const showReceiver = step >= 2
  const complete = received.length === 3
  const readable = complete
    ? 'CACTUS'
    : received.includes(0)
      ? 'CA'
      : 'Nothing yet'
  return (
    <Frame
      label={
        showReceiver
          ? 'Receiver has ' +
            (received.map((i) => words[i]).join(' and ') || 'no pieces') +
            '. Application can read ' +
            readable
          : 'The sender numbers the letters in CACTUS.'
      }
    >
      <Text x={265} y={38} strong>
        {showReceiver ? 'Places at the receiver' : 'One word at the sender'}
      </Text>
      {words.map((w, i) => {
        const split = step !== 0 || on
        const x = split ? 54 + 144 * i : 100 + 108 * i
        const present = received.includes(i)
        const buffered = present && i === 2 && !complete
        return (
          <g
            key={w}
            {...pickProps(
              choose,
              i,
              'Positions ' + (101 + 2 * i) + ' and ' + (102 + 2 * i),
            )}
            className={choose ? 'word-piece picture-choice' : 'word-piece'}
            style={{ transform: `translateX(${x}px)` }}
          >
            <rect
              x="0"
              y="78"
              width="106"
              height="67"
              rx={split ? 9 : 0}
              fill={
                showReceiver
                  ? present
                    ? buffered
                      ? pale
                      : green
                    : paper
                  : pale
              }
              stroke={showReceiver && !present ? '#9da698' : ink}
              strokeWidth="2"
              strokeDasharray={showReceiver && !present ? '5 4' : undefined}
            />
            <Text x={53} y={121} size={34} strong>
              {showReceiver && !present ? '· ·' : w}
            </Text>
            {visibleNumbers && (
              <>
                <Text x={29} y={68} size={16}>
                  {101 + i * 2}
                </Text>
                <Text x={77} y={68} size={16}>
                  {102 + i * 2}
                </Text>
              </>
            )}
            {showReceiver && (
              <Text x={53} y={170} size={15}>
                {!present ? 'Empty' : buffered ? 'Waiting' : 'Readable'}
              </Text>
            )}
          </g>
        )
      })}
      {showReceiver ? (
        <>
          <Text x={265} y={205} strong>
            Reader sees: {readable}
          </Text>
          <Text x={265} y={232} size={16}>
            Next position needed:{' '}
            {complete ? 107 : received.includes(0) ? 103 : 101}
          </Text>
        </>
      ) : (
        <Text x={265} y={203}>
          {step === 0
            ? on
              ? 'Three pieces still spell one word'
              : 'Six letters, written in order'
            : visibleNumbers
              ? 'Position numbers travel with the pieces.'
              : 'Where would each piece fit?'}
        </Text>
      )}
    </Frame>
  )
}
export function Picture({
  topic,
  step,
  on,
  choose,
}: SceneProps & { topic: Topic }) {
  if (topic === 'array-memory')
    return <ArrayPicture step={step} on={on} choose={choose} />
  if (topic === 'ip') return <IpPicture step={step} on={on} choose={choose} />
  return <TcpPicture step={step} on={on} choose={choose} />
}
