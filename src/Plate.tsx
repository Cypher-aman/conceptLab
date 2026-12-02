import { useId } from 'react'

/** Each plate labels the same specimen the learner manipulates in the lesson. */
export default function Plate({
  kind = 'ip',
  compact = false,
}: {
  kind?: string
  compact?: boolean
}) {
  const id = useId().replace(/:/g, '')
  const palette =
    kind === 'tcp'
      ? ['#ffffdf', '#ffbc92', '#f37b58']
      : ['#faf7d4', '#dae2b7', '#ffbd77', '#f18750']
  const names =
    kind === 'tcp'
      ? ['CAN READ', 'MISSING', 'WAITING']
      : ['LETTER', 'PROGRAM', 'COMPUTER', 'NEXT STOP']
  return (
    <svg
      className={'plate ' + (compact ? 'compact' : '')}
      viewBox="0 0 480 304"
      role="img"
      aria-label={
        kind === 'array-memory'
          ? 'Four scorecards. The third card shows three points.'
          : kind === 'tcp'
            ? 'Three byte ranges with a gap between readable and buffered data'
            : 'Exploded view of four nested network protocol layers'
      }
    >
      <defs>
        <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".85" fill="#abb8a0" opacity=".45" />
        </pattern>
      </defs>
      <rect width="480" height="304" fill="#202e29" />
      <rect width="480" height="304" fill={`url(#${id})`} />
      {kind === 'array-memory' ? (
        <g>
          <path d="M54 200H418" stroke="#a3b5a0" strokeDasharray="4 7" />
          {[2, 5, 3, 4].map((score, i) => (
            <g
              key={score}
              transform={`translate(${34 + i * 105} ${86 + (i % 2) * 4})`}
            >
              <rect x="2" y="6" width="91" height="102" rx="9" fill="#121e18" />
              <rect
                width="91"
                height="102"
                rx="9"
                fill={i === 2 ? '#ffbd83' : '#e4e9cd'}
                stroke={i === 2 ? '#ff9b63' : '#aec1a8'}
                strokeWidth="3"
              />
              {(score === 2
                ? [0, 4]
                : score === 3
                  ? [0, 2, 4]
                  : score === 4
                    ? [0, 1, 3, 4]
                    : [0, 1, 2, 3, 4]
              ).map((n) => (
                <circle
                  key={n}
                  cx={[29, 62, 45, 29, 62][n]}
                  cy={[33, 33, 51, 69, 69][n]}
                  r="6.7"
                  fill={i === 2 ? '#a34126' : '#334c40'}
                />
              ))}
            </g>
          ))}
          <path d="M256 211v11h62v-11" stroke="#ffc599" fill="none" />
          <text x="287" y="248" fill="#ffe1bc" textAnchor="middle">
            third score
          </text>
        </g>
      ) : kind === 'tcp' ? (
        <g>
          {['CA', 'CT', 'US'].map((v, i) => (
            <g key={v} transform={`translate(${32 + i * 142} 96)`}>
              <rect
                width="128"
                height="104"
                rx="2"
                fill={i === 1 ? '#23352d' : palette[i]}
                stroke={palette[i]}
                strokeDasharray={i === 1 ? '6 6' : undefined}
              />
              <text
                x="64"
                y="64"
                fontSize="38"
                textAnchor="middle"
                fill={i === 1 ? '#ffbd94' : '#263328'}
              >
                {v}
              </text>
              <text x="64" y="134" textAnchor="middle" fill="#f4eed6">
                {names[i]}
              </text>
            </g>
          ))}
        </g>
      ) : (
        <g>
          <path
            d="M99 69V203 M247 39V170 M310 83V215 M165 116V246"
            stroke="#a4b19c"
            strokeDasharray="3 6"
          />
          {names
            .map((name, i) => ({ name, i }))
            .reverse()
            .map(({ name, i }) => (
              <g key={name} transform={`translate(0 ${i * 38})`}>
                <path
                  d="M77 84 224 37 316 78 168 128Z"
                  fill={palette[i]}
                  stroke="#263728"
                  strokeWidth="2"
                />
                <path
                  d="M77 84 168 128 168 141 77 96Z"
                  fill={palette[i]}
                  stroke="#263728"
                  strokeWidth="2"
                />
                <path
                  d="M168 128 316 78 316 91 168 141Z"
                  fill={palette[i]}
                  stroke="#263728"
                  strokeWidth="2"
                />
                <path d="M300 83H342" stroke="#d6dcc6" />
                <text x="350" y="87" fill="#f2efd9">
                  {name}
                </text>
              </g>
            ))}
          <text
            x="189"
            y="86"
            transform="rotate(-17 189 86)"
            fill="#1e3429"
            fontSize="24"
          >
            H
          </text>
        </g>
      )}
      <g fill="none" stroke="#a5ad96" opacity=".65">
        <path d="M14 30V14H31 M449 14H466V30 M14 274V290H31 M449 290H466V274" />
      </g>
    </svg>
  )
}
