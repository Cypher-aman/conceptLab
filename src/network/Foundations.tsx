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
    ['One transmitter',['A sends','A sends','A sends','A sends'],[0,1,2,3],'In this simplified timeline only A needs airtime. Each cell is one successful transmission opportunity.'],
    ['Add a busy neighbor',['A sends','B sends','B sends','A sends'],[0,3],'Both devices share the channel. A waits while B transmits. Real contention uses listening and random backoff, so the split varies.'],
    ['Introduce interference',['A sends','Retry A','B sends','A sends'],[1],'A missing acknowledgment causes a retry. That slot consumes airtime without delivering new application data.'],
  ],
  join:[
    ['Associate',['Laptop','Access point'],[0,1],'The laptop joins the Wi-Fi link. It still needs IP configuration.'],
    ['Ask for configuration',['Discover','Offer','Request','ACK'],[0,1,2,3],'DHCPv4 grants a lease. Here it supplies 192.168.1.20/24, gateway 192.168.1.1 and a DNS resolver.'],
    ['Find the printer',['ARP request','Printer reply','Neighbor cache'],[0,1,2],'The printer is on the same subnet. ARP asks which MAC address owns 192.168.1.45. The laptop saves the reply temporarily.'],
    ['Deliver the frame',['Laptop','Access point','Printer'],[0,1,2],'The access point bridges the local frame. Its payload is an IP packet addressed to the printer. The internet gateway is outside this path.'],
  ],
}
function Steps({frames,kind}:{frames:Frame[];kind:string}){
 const [index,setIndex]=useState(0)
 const [title,parts,active,description]=frames[index]
 return <><div className="net-controls">{frames.map(([label],i)=><button key={label} aria-pressed={index===i} onClick={()=>setIndex(i)}>{label}</button>)}</div>
 <div className={'net-parts '+(kind==='layers'?'net-layers':'')} aria-label={title}>{parts.map((part,i)=><span key={i} data-active={active.includes(i)}>{part}</span>)}</div><p role="status">{description}</p></>
}
function Delay(){
 const [rate,setRate]=useState(10),[distance,setDistance]=useState(200),[kb,setKb]=useState(10)
 const send=kb*8/rate,travel=distance/200
 return <><div className="net-controls">{[['File (kB)',kb,setKb,[1,10,1000]],['Link (Mb/s)',rate,setRate,[1,10,100]],['Distance (km)',distance,setDistance,[20,200,2000]]].map(([label,value,change,options])=><label key={String(label)}>{String(label)}<select value={Number(value)} onChange={e=>(change as (n:number)=>void)(Number(e.target.value))}>{(options as number[]).map(n=><option key={n}>{n}</option>)}</select></label>)}</div><div className="net-meter"><i style={{flexGrow:send}}/><b style={{flexGrow:travel}}/></div><p role="status">Put bits on the wire: <strong>{send.toFixed(2)} ms</strong>. Travel along the link: <strong>{travel.toFixed(2)} ms</strong>. Total: {(send+travel).toFixed(2)} ms.</p><small>One link, decimal units, propagation at 200,000 km/s. Processing and waiting are excluded.</small></>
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
 return <><div className="net-parts">{['Joined Wi-Fi','Has address','Knows printer','Job delivered'].map((x,i)=><span key={x} data-active={i<n}>{x}</span>)}</div>{n<tasks.length?<><h3>{tasks[n].q}</h3><div className="net-controls">{tasks[n].a.map((a,i)=><button key={a} onClick={()=>{if(i===n%2){setMsg(tasks[n].why);setN(n+1)}else setMsg('Try again. '+tasks[n].why)}}>{a}</button>)}</div></>:<button onClick={()=>{setN(0);setMsg('')}}>Start a fresh laptop</button>}<p role="status">{msg}</p></>
}
export default function Foundations({kind}:{kind:string}){
 return <section className="net-lab" aria-label="Interactive networking model">{kind==='delay'?<Delay/>:kind==='subnet'?<Subnet/>:kind==='lab'?<LocalLab/>:<Steps frames={scenes[kind]} kind={kind}/>}</section>
}
