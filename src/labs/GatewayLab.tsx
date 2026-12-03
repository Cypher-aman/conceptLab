import { useState } from 'react'
import { captureGateway, laptop, publicSocket, server, type GatewayMode } from './gateway'
import './gateway.css'
import TracePlayer from './TracePlayer'

const panels = ['Packet replay', 'Packet capture', 'NAT table', 'Firewall log'] as const
export default function GatewayLab() {
  const [mode,setMode] = useState<GatewayMode>('deny')
  const [runs,setRuns] = useState<GatewayMode[]>([])
  const [panel,setPanel] = useState<typeof panels[number]>('Packet replay')
  const [filter,setFilter] = useState('All')
  const [selected,setSelected] = useState(0)
  const [runIndex,setRunIndex] = useState(0)
  const run = runs[runIndex]
  const capture = run && captureGateway(run)
  const packet = capture && capture.packets[selected]
  function connect() {
    setRunIndex(runs.length)
    setRuns([...runs, mode])
    setPanel('Packet replay')
    setFilter('All')
    setSelected(0)
  }
  return <section className="gateway-lab" aria-label="Gateway troubleshooting lab">
    <header>
      <p className="gateway-label">Gateway console · Virtual network</p>
      <h2>Why can’t the laptop connect to the shop?</h2>
      <p>The laptop is on a private home network. Its gateway has two interfaces: <b>LAN</b> faces the laptop and <b>WAN</b> faces the internet. Connect to the shop and find the last interface that sees its reply.</p>
    </header>
    <div className="gateway-wiring">
      <div><b>Laptop</b><code>{laptop}</code></div>
      <div><b>Gateway</b><span>LAN ↔ WAN</span><code>{publicSocket}</code></div>
      <div><b>Shop server</b><code>{server}</code></div>
    </div>
    <div className="gateway-controls">
      <button className="primary" onClick={connect}>Connect to shop</button>
      <label>Gateway configuration <select value={mode} onChange={e=>setMode(e.target.value as GatewayMode)}>
        <option value="deny">Drop return traffic</option>
        <option value="allow">Allow tracked replies</option>
        <option value="no-mapping">Mapping expires before reply</option>
      </select></label>
    </div>
    <p>Connect starts a fresh TCP handshake. The configuration applies on the next attempt. <b>SYN</b> asks to open a connection, <b>SYN-ACK</b> is the server’s reply, and <b>ACK</b> confirms receipt.</p>
    {capture && <>
      <div className="gateway-result">
        <p role="status"><b>{capture.delivered ? 'TCP connection established' : 'Connection timed out'}</b> · Attempt {runIndex+1}</p>
        {runs.length > 1 && <label>View attempt <select value={runIndex} onChange={e=>{setRunIndex(Number(e.target.value));setSelected(0);setFilter('All')}}>
          {runs.map((item,i)=><option key={i} value={i}>{i+1} · {captureGateway(item).delivered ? 'Connected' : 'Timed out'}</option>)}
        </select></label>}
      </div>
      <div className="gateway-inspector">
        <nav aria-label="Gateway tools">{panels.map(name=><button key={name} aria-pressed={panel===name} onClick={()=>setPanel(name)}>{name}</button>)}</nav>
        {panel==='Packet replay' && <TracePlayer key={runIndex} title="TCP packets across the gateway"
          actors={[{name:'Laptop',address:laptop},{name:'Gateway',address:publicSocket},{name:'Shop server',address:server}]}
          events={[
            ...capture.packets.map(packet=>{
              const hops=packet.at==='LAN' ? [0,1] : [2,1]
              const [from,to]=packet.direction==='In' ? hops : [...hops].reverse()
              return {from,to,label:packet.at+' · '+packet.flag,
                detail:packet.direction==='In' ? 'Packet reaches the gateway on its '+packet.at+' interface.' : 'Gateway forwards the packet out its '+packet.at+' interface.',
                fields:packet.from+' → '+packet.to, protocol:'TCP',visibility:'Visible header'}
            }),
            ...(!capture.delivered ? [{from:1,to:1,label:capture.decision,stopped:true,protocol:'Gateway decision',visibility:'No packet forwarded',
              detail:capture.mapping?'The gateway’s forwarding policy drops the translated reply.':'The gateway has lost the reverse mapping for this reply.'}] : []),
          ]}/>}
        {panel==='Packet capture' && <>
          <label>Interface <select value={filter} onChange={e=>{const value=e.target.value;setFilter(value);setSelected(capture.packets.findIndex(p=>value==='All'||p.at===value))}}>
            <option>All</option><option>LAN</option><option>WAN</option>
          </select></label>
          <div className="gateway-table" tabIndex={0} aria-label="Captured packets"><table>
            <thead><tr>{['Packet','Interface','Source','Destination','TCP flag'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{capture.packets.map((row,i)=>(filter==='All'||row.at===filter)&&<tr key={i} data-selected={selected===i}>
              <th scope="row"><button aria-pressed={selected===i} onClick={()=>setSelected(i)}>#{i+1}<span className="sr-only"> {row.flag}</span></button></th><td>{row.at} · {row.direction}</td><td>{row.from}</td><td>{row.to}</td><td>{row.flag}</td>
            </tr>)}</tbody>
          </table></div>
          {packet && <p className="gateway-evidence" role="status"><b>Packet #{selected+1}.</b> {[
            'The laptop sends the opening SYN using its private source address and temporary port.',
            'Compare this with packet #1. The gateway rewrote the source address and port. The destination stayed the same.',
            'The server replied to the address and port it saw. This entry proves the reply reached the WAN interface. Look for a matching LAN Out SYN-ACK.',
            'The translated reply leaves the LAN interface addressed to the original laptop socket.',
            'The laptop received the reply and confirms it with an ACK.',
            'The confirmation leaves with the same public source used for the opening SYN.',
          ][selected]}</p>}
        </>}
        {panel==='NAT table' && <div className="gateway-evidence">
          <h3>Return address lookup</h3>
          <div className="gateway-table" tabIndex={0} aria-label="NAT mapping"><table>
            <thead><tr><th scope="col">Protocol</th><th scope="col">Public endpoint</th><th scope="col">Private endpoint</th><th scope="col">State at reply</th></tr></thead>
            <tbody><tr><td>TCP</td><td>{publicSocket}</td><td>{capture.mapping ? laptop : '—'}</td><td>{capture.mapping ? 'Active' : 'Expired'}</td></tr></tbody>
          </table></div>
          <p>{capture.mapping ? <>The gateway looks up <code>{publicSocket}</code> and rewrites the reply’s destination to <code>{laptop}</code>.</> : <>The mapping was present when the SYN left. It expired before the reply, so the lookup for <code>{publicSocket}</code> has no matching laptop socket.</>}</p>
          <p>The number after the colon is the TCP port. This gateway translates both the address and the port. The mapping lets replies find the process that opened the connection.</p>
        </div>}
        {panel==='Firewall log' && <div className="gateway-evidence"><h3>{capture.decision}</h3>
          <p><code>{!capture.mapping ? 'lookup=miss forward=not-reached' : 'chain=forward state=tracked action=' + (capture.delivered ? 'accept' : 'drop')}</code></p>
          <p>{!capture.mapping ? 'The reply never reached the forwarding rule for this laptop. Reverse translation could not identify its destination.' : capture.delivered ? 'The gateway recognized the reply as part of the outbound flow. The forwarding policy allowed it onto the LAN.' : 'The reply matched a tracked flow and the gateway translated its destination. The forwarding policy then dropped it before it reached the LAN.'}</p>
        </div>}
      </div>
    </>}
    <details className="bench-help"><summary>Follow a worked diagnosis</summary>
      <ol>
        <li>Use <b>Drop return traffic</b> and connect. Compare packets #1 and #2 to see what the gateway rewrote.</li>
        <li>Find the WAN SYN-ACK and check for a LAN SYN-ACK. Open the NAT table and firewall log to explain the missing LAN packet.</li>
        <li>Change to <b>Allow tracked replies</b>, connect again, and look for both the LAN SYN-ACK and the final ACK.</li>
        <li>Try <b>Mapping expires before reply</b>. The laptop sees a timeout again. Use the NAT table to tell the two failures apart.</li>
      </ol>
    </details>
    <p className="gateway-label">Simulated TCP packets and gateway records. The lab shows the handshake and uses documentation addresses.</p>
  </section>
}
