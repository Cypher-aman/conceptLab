import { useState } from 'react'

const routes = [
  { prefix: '0.0.0.0/0', nextHop: 'ISP' },
  { prefix: '10.12.0.0/16', nextHop: 'Office router' },
  { prefix: '10.12.4.0/24', nextHop: 'Lab router' },
]
const destinations = ['10.12.4.7', '10.12.5.7', '203.0.113.7']
const toNumber = (ip: string) => ip.split('.').reduce((value, octet) => value * 256 + Number(octet), 0)

function matchingRoutes(destination: string) {
  return routes.filter(({ prefix }) => {
    const [network, length] = prefix.split('/')
    const blockSize = 2 ** (32 - Number(length))
    return Math.floor(toNumber(network) / blockSize) === Math.floor(toNumber(destination) / blockSize)
  })
}

export function RouteChoice() {
  const [destination, setDestination] = useState(destinations[0])
  const [checked, setChecked] = useState(false)
  const matches = matchingRoutes(destination)
  const winner = matches.at(-1)

  return (
    <div className="course-experiment">
      <label>Packet destination <select value={destination} onChange={(event) => {
        setDestination(event.target.value)
        setChecked(false)
      }}>{destinations.map((value) => <option key={value}>{value}</option>)}</select></label>
      <table className="net-table">
        <thead><tr><th scope="col">Prefix</th><th scope="col">Next hop</th><th scope="col">Result</th></tr></thead>
        <tbody>{routes.map((route) => (
          <tr key={route.prefix} className={checked && winner === route ? 'route-selected' : undefined}>
            <th scope="row">{route.prefix}</th><td>{route.nextHop}</td>
            <td>{!checked ? 'Waiting' : winner === route ? 'Selected' : matches.includes(route) ? 'Matches' : 'No match'}</td>
          </tr>
        ))}</tbody>
      </table>
      <button onClick={() => setChecked(true)}>Check this destination</button>
      <p role="status">{checked && winner ? 'The longest matching prefix sends this packet to the ' + winner.nextHop + '.' : 'Change the destination to test a different prefix.'}</p>
    </div>
  )
}

export function ResolverClock() {
  const [seconds, setSeconds] = useState(0)
  const changed = seconds >= 30
  const expired = seconds >= 60
  return (
    <div className="course-experiment">
      <label>Seconds after the first lookup <input aria-valuetext={seconds + ' seconds'} type="range" min="0" max="90" value={seconds}
        onChange={(event) => setSeconds(Number(event.target.value))} /> <output>{seconds} s</output></label>
      <dl className="timing-key">
        <div><dt>Authoritative record</dt><dd>198.51.100.{changed ? '20' : '10'}</dd></div>
        <div><dt>Warm resolver</dt><dd>198.51.100.{expired ? '20' : '10'}</dd></div>
        <div><dt>New resolver</dt><dd>198.51.100.{changed ? '20' : '10'}</dd></div>
      </dl>
      <p role="status">{expired ? 'At 60 seconds the original cache entry expires. The next query can fetch the new address.' : changed ? 'The two resolvers now disagree. The original answer remains cached until 60 seconds.' : 'Both resolvers agree until the authoritative record changes at 30 seconds.'}</p>
    </div>
  )
}
