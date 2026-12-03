import { useState } from 'react'
import './advanced-network.css'

export function tcpBudget(capacity:number,buffered:number,flight:number,cwnd:number) {
  const rwnd=Math.max(0,capacity-buffered)
  const limit=Math.min(rwnd,cwnd)
  return {rwnd,limit,allowance:Math.max(0,limit-flight)}
}

export function TcpWindowLab() {
  const [buffered,setBuffered]=useState(2)
  const [flight,setFlight]=useState(3)
  const [cwnd,setCwnd]=useState(12)
  const {rwnd,limit,allowance}=tcpBudget(16,buffered,flight,cwnd)
  return <section className="advanced-network" aria-label="TCP send window calculator">
    <h3>Which limit stops the sender first?</h3>
    <p>Assume the sender just received an ACK carrying the advertised window shown below. In this snapshot, outstanding bytes count against the sending allowance. The receiver buffer holds 16 KiB.</p>
    <div className="advanced-controls">
      <label>Receiver bytes held · {buffered} KiB<input type="range" min="0" max="16" value={buffered} onChange={e=>setBuffered(Number(e.target.value))}/></label>
      <label>Bytes in flight · {flight} KiB<input type="range" min="0" max="16" value={flight} onChange={e=>setFlight(Number(e.target.value))}/></label>
      <label>Congestion window · {cwnd} KiB<input type="range" min="1" max="24" value={cwnd} onChange={e=>setCwnd(Number(e.target.value))}/></label>
    </div>
    <div className="advanced-controls">
      <button onClick={()=>setBuffered(16)}>Receiver stops reading</button>
      <button onClick={()=>{setBuffered(0);setCwnd(4)}}>Model congestion response</button>
      <button onClick={()=>{setBuffered(0);setFlight(0)}}>App drains and ACKs arrive</button>
    </div>
    <div className="advanced-evidence">
      <div><h4>Receiver flow control</h4><p>{rwnd} KiB advertised = 16 − {buffered} KiB held</p>
        <meter min="0" max="16" value={buffered} aria-label="Receiver buffer used"/></div>
      <div><h4>Sender congestion control</h4><p>{cwnd} KiB congestion window</p><p>{flight} KiB already in flight</p></div>
    </div>
    <div className="advanced-heading" aria-live="polite"><h4>Can send {allowance} KiB more</h4>
      <p>Smaller window: {limit} KiB. Subtract {flight} KiB in flight and stop at zero. {rwnd===0?'The receiver advertises a closed window.':rwnd<cwnd?'The receiver window is tighter.':rwnd>cwnd?'The congestion window is tighter.':'Both windows have the same bound.'}</p></div>
    <p>This calculator shows flow and congestion constraints in a single snapshot. A live TCP sender also tracks acknowledgments, retransmissions and the sequence numbers covered by window updates.</p>
  </section>
}

export function simulatePathMtu(linkMtu:number,overhead:number,packetSize:number,feedback:boolean) {
  const effective=linkMtu-overhead
  const firstPass=packetSize<=effective
  return {effective,firstPass,retrySize:firstPass||!feedback?packetSize:effective,delivered:firstPass||feedback}
}

export function PathMtuLab() {
  const [link,setLink]=useState(1500)
  const [overhead,setOverhead]=useState(220)
  const [packet,setPacket]=useState(1500)
  const [feedback,setFeedback]=useState(true)
  const result=simulatePathMtu(link,overhead,packet,feedback)
  return <section className="advanced-network" aria-label="Tunnel path MTU calculator">
    <h3>Find the packet size that works through the tunnel</h3>
    <p>This tunnel adds bytes before a packet goes onto the outgoing link. The inner IPv4 packet has Don’t Fragment set. Compare a small request with a larger upload.</p>
    <div className="advanced-controls">
      <label>Outgoing link MTU<select value={link} onChange={e=>setLink(Number(e.target.value))}><option value="1500">1,500 bytes</option><option value="1420">1,420 bytes</option></select></label>
      <label>Encapsulation overhead<select value={overhead} onChange={e=>setOverhead(Number(e.target.value))}><option value="60">60 bytes</option><option value="120">120 bytes</option><option value="220">220 bytes</option></select></label>
      <label>Inner packet · {packet} bytes<input type="range" min="900" max="1500" step="10" value={packet} onChange={e=>setPacket(Number(e.target.value))}/></label>
      <label>ICMP size feedback<select value={feedback?'allow':'deny'} onChange={e=>setFeedback(e.target.value==='allow')}><option value="allow">Delivered to sender</option><option value="deny">Filtered on return</option></select></label>
    </div>
    <div className="advanced-evidence">
      <div><h4>Tunnel entry</h4><p>Outer packet {packet+overhead} bytes = {packet} inner + {overhead} overhead. Outgoing link allows {link} bytes.</p></div>
      <div><h4>First attempt</h4><p>{result.firstPass?'Packet fits and is forwarded.':feedback?'Dropped. The sender receives Fragmentation Needed.':'Dropped. The sender never receives the size feedback.'}</p></div>
    </div>
    <div className="advanced-heading" aria-live="polite"><h4>{result.firstPass?'Delivered on first attempt':result.delivered?'Delivered after resizing':'Upload stalls at this boundary'}</h4>
      <p>Effective inner MTU: {result.effective} bytes. {result.firstPass?'No retry needed.':result.delivered?'Sender repacketizes at up to '+result.retrySize+' bytes.':'The next attempt still sends '+result.retrySize+' bytes in this model.'}</p></div>
  </section>
}
