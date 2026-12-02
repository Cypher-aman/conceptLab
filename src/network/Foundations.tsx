import {JoinStory, Room} from './Room'
import {useState} from 'react'
import './foundations.css'

type Frame = [string, string[], number[], string]
const scenes: Record<string,Frame[]> = {
  networks: [
    ['Local delivery',['Laptop','Switch','Printer'],[0,1,2],'The switch connects devices on one local network. The laptop can print even if the internet connection is unplugged.'],
    ['Reach another network',['Laptop','Home router','ISP','Web server'],[0,1,2,3],'The laptop sends a remote request to its gateway. The router forwards it toward a different network. The server responds to the client.'],
    ['Disconnect the gateway',['Laptop','Home router','ISP','Web server'],[0],'The remote request stops at home. Local devices can still exchange frames through the switch.'],
  ],
  layers:[
    ['Start with a request',['HTTP request'],[0],'The browser asks the server for a resource. This example assumes an established, unencrypted HTTP/1.1 connection.'],
    ['Choose the application',['TCP segment','HTTP request'],[0],'TCP adds source and destination ports and sequence information. A port helps identify the application endpoint.'],
    ['Choose the computer',['IP packet','TCP segment','HTTP request'],[0],'IP adds source and destination addresses. Routers read the destination IP to forward the packet.'],
    ['Choose the next device',['Ethernet frame','IP packet','TCP segment','HTTP request'],[0],'Ethernet adds local MAC addresses. On a remote delivery the first destination MAC belongs to the gateway.'],
  ],
  ethernet:[
    ['Send from A to B',['A · port 1','Switch','B · port 2','C · port 3'],[0,1,2,3],'The empty switch learns A on port 1 from the source address. B is unknown, so it copies the frame to ports 2 and 3 in this VLAN. Only B accepts it as its own.'],
    ['Reply from B',['A · port 1','Switch','B · port 2','C · port 3'],[2,1,0],'The switch learns B on port 2. It already knows A, so only port 1 receives the reply.'],
    ['Send to B again',['A · port 1','Switch','B · port 2','C · port 3'],[0,1,2],'The table now maps B to port 2. Port 3 gets no copy. Nothing about the destination IP had to change.'],
  ],
  wifi:[
    ['One transmitter',['A sends','A sends','A sends','A sends'],[0,1,2,3],'In this simplified timeline only A needs airtime. Each cell represents a transmission attempt.'],
    ['Add a busy neighbor',['A sends','B sends','B sends','A sends'],[0,3],'Both devices share the channel. A waits while B transmits. Real contention uses listening and random backoff, so the split varies.'],
    ['Introduce interference',['A lost','Retry A','B sends','A sends'],[1],'A missing acknowledgment causes a retry. That slot consumes airtime without delivering new application data.'],
  ],

}
export function SwitchTrace({phase}:{phase:number}){
 const paths: string[]=phase<0?[]:phase===0?['M39 58H148L248 30','M39 58H148L248 88']:phase===1?['M248 30L148 58H39']:['M39 58H148L248 30']
 return <svg viewBox="0 0 292 116" className="switch-trace" role="img" aria-label={phase<0?'A, B and C are connected to the switch':['A sends; the switch copies to B and C','B replies; only A receives the reply','A sends again; only B receives a copy'][phase]}>
 <path className="room-wire" d="M39 58H148L248 30M148 58L248 88"/>
 {paths.map(path=><path key={path} d={path} className="room-route"/>)}
 {[[39,58,'A'],[148,58,'Switch'],[248,30,'B'],[248,88,'C']].map(([x,y,label])=><g key={label} transform={`translate(${x} ${y})`}><rect x="-23" y="-15" width="46" height="30" rx="6"/><text textAnchor="middle" y="5">{label}</text></g>)}
 {paths.map(path=><circle key={path} className="room-signal" r="4"><animateMotion dur="1.6s" repeatCount="2" fill="freeze" path={path}/></circle>)}</svg>
}
function Steps({frames,kind}:{frames:Frame[];kind:string}){
 const [index,setIndex]=useState(0)
 const [title,parts,,description]=frames[index]
 return <><div className="net-controls">{frames.map(([label],i)=><button key={label} aria-pressed={index===i} onClick={()=>setIndex(i)}>{label}</button>)}</div>
 {kind==='networks'?<Room offline={index===2} path={index===0?['laptop','box','printer']:index===1?['laptop','box','web']:['laptop','box']} caption={['Local: laptop → home switch → printer','Remote: laptop → gateway → internet','Uplink disconnected: the remote path ends at the gateway'][index]}/>:
 kind==='layers'?<div aria-label="Nested protocol wrappers">{parts.reduceRight<React.ReactNode>((inside,name)=><div className="net-stack" key={name}><b>{name}</b>{inside}</div>,null)}</div>:
 kind==='ethernet'?<><SwitchTrace phase={index}/><p><b>Copies leave:</b> {['ports 2 and 3','port 1 only','port 2 only'][index]}</p><table className="net-table"><caption>Switch memory after this frame</caption><thead><tr><th>Device</th><th>Last seen on</th></tr></thead><tbody><tr><td>A</td><td>Port 1</td></tr>{index>0&&<tr><td>B</td><td>Port 2</td></tr>}</tbody></table></>:
 <><small>Channel use over time →</small><div key={index} className="net-slot">{parts.map((part,i)=><span key={i} style={{animationDelay:i*0.28+'s'}} className={part.includes('Retry')?'retry':part.startsWith('B')?'peer':''}>{part}</span>)}</div><p><b>New A data delivered:</b> {index===0?'4 of 4 slots':index===1?'2 of 4 slots':'2 distinct pieces across 3 attempts by A'}</p></>}
 <p role="status">{description}</p></>
}
function Delay(){
 const [rate,setRate]=useState(10),[distance,setDistance]=useState(200),[kb,setKb]=useState(10)
 const send=kb*8/rate,travel=distance/200
 return <><div className="net-controls">{[['File (kB)',kb,setKb,[1,10,1000]],['Link (Mb/s)',rate,setRate,[1,10,100]],['Distance (km)',distance,setDistance,[20,200,2000]]].map(([label,value,change,options])=><label key={String(label)}>{String(label)}<select value={Number(value)} onChange={e=>(change as (n:number)=>void)(Number(e.target.value))}>{(options as number[]).map(n=><option key={n}>{n}</option>)}</select></label>)}</div><small>Orange = putting bits on the link · blue = travel time</small><div className="net-meter" style={{width:Math.max(8, Math.log2(1+send+travel)/Math.log2(8011)*100)+'%'}}><i style={{flexGrow:send}}/><b style={{flexGrow:travel}}/></div><p role="status">Put bits on the wire: <strong>{send.toFixed(2)} ms</strong>. Travel along the link: <strong>{travel.toFixed(2)} ms</strong>. Total: {(send+travel).toFixed(2)} ms.</p><small>Bar length uses a logarithmic scale; the two colors show their shares. One link, decimal units, propagation at 200,000 km/s. Processing and waiting are excluded.</small></>
}
function Subnet(){
 const [prefix,setPrefix]=useState(24)
 const width=2**(32-prefix),local=140<width
 return <><label>Prefix on 192.168.1.20 <select value={prefix} onChange={e=>setPrefix(+e.target.value)}>{[24,25,26,27].map(n=><option key={n} value={n}>/{n}</option>)}</select></label><div className="net-range"><i style={{width:width/256*100+'%'}}/><b style={{left:'7.8%'}}>L</b><b style={{left:'54.7%'}}>P</b></div><p role="status">Laptop (L) belongs to 192.168.1.0–192.168.1.{width-1}. Printer (P) is at 192.168.1.140. {local?'Inside: resolve the printer’s MAC and send directly.':'Outside: resolve the gateway’s MAC and give the packet to the gateway.'}</p></>
}
const tasks=[
 {q:'The laptop can see the Wi-Fi network. How does it join the local link?',a:['Associate with the access point','Send the print job to the ISP'],why:'Association establishes local Wi-Fi connectivity.'},
 {q:'It has joined but lacks an IPv4 configuration. What should it request?',a:['The printer’s MAC address','A DHCP lease'],why:'The lease supplies an IP address, subnet mask and other settings.'},
 {q:'Laptop .20/24 and printer .45/24 share 192.168.1. Which address must the laptop resolve?',a:['The printer’s MAC','The gateway’s MAC'],why:'Both addresses fall in the same /24. ARP resolves the printer directly.'},
 {q:'The internet uplink is unplugged. Which path still works?',a:['Through the ISP','Through the local access point to the printer'],why:'Local forwarding delivers the print job without crossing the gateway.'},
]
function LocalLab(){
 const [n,setN]=useState(0),[msg,setMsg]=useState('')
 return <><Room offline path={n===0?['laptop']:n===1?['laptop','box']:n===2?['box','laptop']:n===3?['printer','box','laptop']:['laptop','box','printer']} caption={['The laptop has just arrived.','The radio link is working.','The laptop now has its network settings.','The printer has identified its local address.','Print data reached the printer with the uplink disconnected.'][n]}/><div className="net-parts">{['Joined Wi-Fi','Has address','Knows printer','Job delivered'].map((x,i)=><span key={x} data-active={i<n}>{x}</span>)}</div>{n<tasks.length?<><h3>{tasks[n].q}</h3><div className="net-controls">{tasks[n].a.map((a,i)=><button key={a} onClick={()=>{if(i===n%2){setMsg(tasks[n].why);setN(n+1)}else setMsg('Try again. '+tasks[n].why)}}>{a}</button>)}</div></>:<button onClick={()=>{setN(0);setMsg('')}}>Start a fresh laptop</button>}<p role="status">{msg}</p></>
}
export default function Foundations({kind}:{kind:string}){
 return <section className="net-lab" aria-label="Interactive networking model">{kind==='join'?<JoinStory/>:kind==='delay'?<Delay/>:kind==='subnet'?<Subnet/>:kind==='lab'?<LocalLab/>:<Steps frames={scenes[kind]} kind={kind}/>}</section>
}
