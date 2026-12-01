import { useState } from 'react'
import { motion } from 'motion/react'

const nodes = ['Sender', 'Router A', 'Router B', 'Destination']
export default function IpRoute() {
  const [ttl, setTtl] = useState(3)
  const [hop, setHop] = useState(0)
  const [inspecting, setInspecting] = useState(false)
  const [pinned, setPinned] = useState(false)
  const dropped = hop > 0 && hop < 3 && hop >= ttl
  const remaining = Math.max(0, ttl - Math.min(hop, 2))
  const advance = () => { if (!dropped && hop < 3) setHop(hop + 1) }

  return <div className="scene">
    <div className="scene-controls">
      <label>Starting TTL<select value={ttl} onChange={event => { setTtl(Number(event.target.value)); setHop(0) }}>
        {[1, 2, 3, 4].map(value => <option key={value}>{value}</option>)}
      </select></label>
      <button onClick={() => setHop(0)}>Reset route</button>
    </div>
    <div className="route-diagram">
      {nodes.map((node, i) => <button key={node} className="route-node" data-active={hop === i}
        disabled={hop === 3 || dropped || i !== hop + 1} onClick={advance}>{node}</button>)}
      <motion.button className="route-packet" type="button" aria-pressed={pinned}
        layout style={{ gridColumn: hop + 1 }} onPointerEnter={() => setInspecting(true)}
        onPointerLeave={() => setInspecting(false)} onFocus={() => setInspecting(true)}
        onBlur={() => setInspecting(false)} onClick={() => setPinned(!pinned)}>
        {dropped ? 'Dropped' : 'IP packet'}
      </motion.button>
    </div>
    <div className="scene-inspector">
      <p role="status">{dropped ? nodes[hop] + ' dropped the packet because TTL reached zero.' :
        hop === 3 ? 'The destination received the packet.' :
        'Select ' + nodes[hop + 1] + ' to forward the packet.'}</p>
      {(inspecting || pinned) && <code>192.0.2.10 → 203.0.113.20 · TTL {remaining}</code>}
    </div>
  </div>
}
