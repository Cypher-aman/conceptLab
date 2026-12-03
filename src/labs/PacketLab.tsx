import { useState, type ReactNode } from 'react'
import { emptyLink, forwardPacket, receiveDatagram, routes, tcpNextAck, tcpReceive, tickLink } from './packetEngine'
import './browser-lab.css'

export const usesPacketLab = (slug:string) => ['link-performance','queues-and-jitter','ip','forwarding-and-mtu','tcp','udp'].includes(slug)

export default function PacketLab({ slug }: { slug:string }) {
  const [mode,setMode]=useState(slug==='tcp'?'tcp':slug==='udp'?'udp':['ip','forwarding-and-mtu'].includes(slug)?'route':'queue')
  return <section className="browser-lab packet-lab" aria-label="Virtual packet network">
    <header className="browser-lab-heading"><div><h2>Packet workbench</h2><p>Run and inspect packets in an isolated virtual network.</p></div>
      <label>Experiment <select value={mode} onChange={e=>setMode(e.target.value)}>
        <option value="queue">Link and queue</option><option value="route">IPv4 router</option><option value="tcp">TCP receiver</option><option value="udp">UDP sockets</option>
      </select></label></header>
    {mode==='queue'?<Queue />:mode==='route'?<Router />:mode==='tcp'?<Tcp />:<Udp />}
  </section>
}

function Input({label,value,onChange,min,max}:{label:string;value:number;onChange:(value:number)=>void;min:number;max:number}) {
  return <label>{label} <input type="range" min={min} max={max} value={value} onChange={e=>onChange(Number(e.target.value))}/><output>{value}</output></label>
}

function Lane({title,children}:{title:string;children:ReactNode}) {
  return <div><strong>{title}</strong><div className="packet-lane">{children}</div></div>
}

function Log({events}:{events:string[]}) {
  return <ol className="packet-log" aria-label="Event capture" aria-live="polite">
    {events.length===0&&<li>No events yet.</li>}
    {events.map((event,i)=><li key={i}>{event}</li>)}
  </ol>
}

function Queue(){
  const [incoming,arrivals]=useState(5)
  const [rate,setRate]=useState(3)
  const [buffer,setBuffer]=useState(4)
  const [state,setState]=useState(emptyLink)
  return <><p>Offer more packets than the link can send. Watch the queue fill over successive ticks, then reduce the offered load and drain it.</p>
    <div className="browser-lab-tools">
      <Input label="New packets per tick" value={incoming} onChange={arrivals} min={0} max={10}/>
      <Input label="Link capacity" value={rate} onChange={setRate} min={1} max={10}/>
      <Input label="Queue limit" value={buffer} onChange={setBuffer} min={0} max={12}/>
    </div>
    <div className="browser-lab-tools"><button className="primary" onClick={()=>setState(s=>tickLink(s,incoming,rate,buffer))}>Advance one tick</button><button onClick={()=>setState(emptyLink())}>Reset</button></div>
    <div className="packet-grid">
      <Lane title={'Queued · '+state.queue.length}>{state.queue.map(p=><span key={p.id}>{p.id}</span>)}</Lane>
      <Lane title={'Delivered · '+state.received.length}>{state.received.slice(-10).map(p=><span key={p.id}>{p.id}</span>)}</Lane>
      <Lane title={'Dropped · '+state.dropped}>{state.dropped>0&&<span>Buffer full</span>}</Lane>
    </div><Log events={state.events}/></>
}

function Router(){
  const [destination,setDestination]=useState('10.12.4.7')
  const [ttl,setTtl]=useState(3)
  const [bytes,setBytes]=useState(1400)
  const [enabled,setEnabled]=useState(true)
  const [last,setLast]=useState<ReturnType<typeof forwardPacket>>()
  return <><p>Send the packet with IPv4’s Don’t Fragment flag set. Change its destination, TTL, or size and compare the router’s decision.</p>
    <div className="browser-lab-tools">
      <label>Destination <select value={destination} onChange={e=>setDestination(e.target.value)}>{['10.12.4.7','10.12.5.7','203.0.113.7'].map(ip=><option key={ip}>{ip}</option>)}</select></label>
      <Input label="TTL" value={ttl} onChange={setTtl} min={1} max={6}/>
      <Input label="Bytes" value={bytes} onChange={setBytes} min={1200} max={1600}/>
      <label><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Install /24 route</label>
    </div>
    <div className="packet-grid">{routes.filter(r=>enabled||r.mask!==24).map(r=><Lane key={r.mask} title={r.network+'/'+r.mask}><span>{r.next}</span><span>MTU {r.mtu}</span></Lane>)}</div>
    <button className="primary" onClick={()=>setLast(forwardPacket(destination,ttl,bytes,enabled))}>Forward packet</button>
    <p role="status">{last&&[last.route?.next,last.result].filter(Boolean).join(' · ')}</p></>
}

function Tcp(){
  const [bytes,setBytes]=useState<number[]>([])
  const [events,setEvents]=useState<string[]>([])
  const next=tcpNextAck(bytes)
  function deliver(start:number){
    const received=tcpReceive(bytes,start,4)
    setBytes(received)
    setEvents(previous=>[...previous,`Received bytes ${start}–${start+3} · cumulative ACK ${tcpNextAck(received)}`].slice(-16))
  }
  return <><p>Deliver the third segment before the second. Observe which byte is acknowledged next and which bytes the application can read.</p>
    <div className="browser-lab-tools">
      {[1,5,9].map(start=><button key={start} onClick={()=>deliver(start)}>Deliver {start}–{start+3}</button>)}
      <button onClick={()=>{setBytes([]);setEvents([])}}>Reset</button>
    </div>
    <div className="packet-grid">
      <Lane title="Receive positions">{Array.from({length:12},(_,i)=><span className={bytes.includes(i+1)?'packet-present':'packet-missing'} key={i}>{i+1}</span>)}</Lane>
      <Lane title="Application can read"><span>{next===1?'No bytes yet':'Bytes 1–'+(next-1)}</span></Lane>
      <Lane title="Next ACK"><span>{next}</span></Lane>
    </div><Log events={events}/></>
}

function Udp(){
  const [port,setPort]=useState(4001)
  const [listen,setListen]=useState(true)
  const [id,setId]=useState(0)
  const [logs,setLogs]=useState<string[]>([])
  return <><p>Send datagrams to two applications on the same host. Stop one listener or choose an unused port to see what changes.</p>
    <div className="browser-lab-tools">
      <label>Destination port <select value={port} onChange={e=>setPort(Number(e.target.value))}>{[53,4000,4001].map(p=><option key={p}>{p}</option>)}</select></label>
      <label><input type="checkbox" checked={listen} onChange={e=>setListen(e.target.checked)}/> Game listening on 4000</label>
    </div>
    <div className="packet-grid"><Lane title="Resolver"><span>UDP 53</span></Lane><Lane title="Game"><span>{listen?'UDP 4000':'Closed'}</span></Lane></div>
    <div className="browser-lab-tools"><button className="primary" onClick={()=>{
      const packet={id:id+1,port,ttl:4,bytes:200}
      const target=receiveDatagram(packet,listen?[53,4000]:[53])
      setId(packet.id);setLogs(s=>[...s,`Datagram ${packet.id} · destination port ${port} · ${target===null?'no matching socket':'delivered to socket '+target}`].slice(-16))
    }}>Send datagram</button><button onClick={()=>{setLogs([]);setId(0)}}>Reset</button></div><Log events={logs}/></>
}
