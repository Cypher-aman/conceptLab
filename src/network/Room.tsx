import {useState} from 'react'

type Device = 'laptop'|'box'|'printer'|'web'
const positions:Record<Device,[number,number]>={laptop:[54,104],box:[155,62],printer:[257,104],web:[155,170]}
const names:Record<Device,string>={laptop:'Laptop',box:'Home router',printer:'Printer',web:'Internet'}
function Icon({device}:{device:Device}){
 switch(device){
 case 'laptop':return <><rect x="-20" y="-17" width="40" height="27" rx="3"/><path d="M-20 11l-6 5h52l-6-5Z"/><path d="M-13 4l6-6 5 3 10-8"/></>
 case 'box':return <><rect x="-23" y="0" width="46" height="13" rx="4"/><path d="M-17 0l-3-16M17 0l3-16M-9-13q9-7 18 0m-13 5q4-3 8 0M-14 6h3m4 0h3"/></>
 case 'printer':return <><rect x="-21" y="-8" width="42" height="22" rx="4"/><path d="M-13-8v-13h26v13M-12 6h24v14h-24zM-7 13h14"/></>
 case 'web':return <><circle r="17"/><ellipse rx="7" ry="17"/><path d="M-16-5h32m-32 10h32"/></>
 }
}
export function Room({path,caption,offline=true}:{path:Device[];caption:string;offline?:boolean}){
 const points=path.map(d=>positions[d].join(' '));const route='M'+points.join(' L')
 return <figure className="room"><svg viewBox="0 0 310 230" role="img" aria-label={caption}>
 <path className="room-wire" d="M54 104L155 62L257 104"/><path className="room-wire" strokeDasharray={offline?'4 5':undefined} d="M155 111V143"/>
 {path.length>1&&<path className="room-route" d={route}/>}
 {(Object.keys(positions) as Device[]).map(d=><g key={d} transform={'translate('+positions[d].join(' ')+')'} className={path.includes(d)?'room-device lit':'room-device'}><rect x="-32" y="-27" width="64" height="52" rx="10"/><g className="device-icon"><Icon device={d}/></g><text y="40" textAnchor="middle">{names[d]}</text></g>)}
 {path.length>1&&<circle key={caption} r="5" className="room-signal"><animateMotion dur="1.65s" repeatCount="2" fill="freeze" path={route}/></circle>}
 {offline&&<text x="169" y="132" className="wire-note">Internet disconnected</text>}
 </svg><figcaption>{caption}</figcaption></figure>
}
type Exchange={title:string;action:string;path:Device[];line:string;why:string}
const exchanges:Exchange[]=[
 {title:'You open your laptop',action:'Choose Home Wi-Fi',path:['laptop'],line:'The print job is still on the laptop.',why:'The printer is plugged into the home router. The laptop has just arrived. It knows the printer’s IP address from its setup card, but it has no connection yet.'},
 {title:'The laptop joins the radio link',action:'Ask for settings',path:['laptop','box'],line:'Laptop → access point: join this Wi-Fi network.',why:'The access point is the radio in the home box. With the correct Wi-Fi credentials, the laptop can exchange local messages. It still needs its own IP address.'},
 {title:'Discover: is anyone assigning addresses?',action:'See the offer',path:['laptop','box'],line:'Laptop → local network: I need an address.',why:'The laptop does not yet know the address of a configuration service. It broadcasts a discovery message. Here the home box also runs DHCP, the service that lends out addresses.'},
 {title:'Offer: an address is available',action:'Request this address',path:['box','laptop'],line:'DHCP service → laptop: I can offer 192.168.1.20.',why:'Think of an IP address as a return address for this visit. This is an offer; the laptop has not finished acquiring it.'},
 {title:'Request: the laptop accepts the offer',action:'Confirm the lease',path:['laptop','box'],line:'Laptop → DHCP service: I would like that address.',why:'A network can have more than one DHCP server. The request identifies the offer the laptop chose.'},
 {title:'Acknowledgment: the settings are confirmed',action:'Find the printer',path:['box','laptop'],line:'DHCP service → laptop: use .20 on this network.',why:'The lease gives the laptop 192.168.1.20/24 for a period of time. Here /24 puts the printer at 192.168.1.45 in the same local group. The laptop can send directly to it.'},
 {title:'Who owns the printer’s IP address?',action:'Hear the printer reply',path:['laptop','box','printer'],line:'Laptop → local devices: who has 192.168.1.45?',why:'An IP address identifies the destination, but this local delivery also needs a device label called a MAC address. ARP is the question that finds it. The access point passes the question onto the wired network.'},
 {title:'The printer identifies itself',action:'Send the print job',path:['printer','box','laptop'],line:'Printer → laptop: that IP is mine; use my MAC.',why:'The laptop saves the IP-to-MAC pairing in a temporary neighbor table. The next job can reuse it until the entry expires.'},
 {title:'The job reaches the printer',action:'Start again',path:['laptop','box','printer'],line:'Laptop → local bridge → printer: print data.',why:'The box bridges the wireless and wired parts of the same network. The job never crosses its internet uplink. This is the local path for the job’s data; the print protocol can exchange many packets.'}
]
export function JoinStory({ guided = false }: { guided?: boolean } = {}) {
 const [i,setI]=useState(0);const s=exchanges[i]
 if (guided) return (
   <section className="visual-lesson network-journey" aria-label="Join a network walkthrough">
     <div className="micro-copy">
       <small>Home printing · {i + 1} of {exchanges.length}</small>
       <h2>{s.title}</h2>
     </div>
     <div className="visual-stage"><Room path={s.path} caption={s.line} /></div>
     <div className="micro-caption" role="status"><p>{s.why}</p></div>
     <div className="micro-actions">
       <button className="primary" onClick={() => setI((i + 1) % exchanges.length)}>{s.action}</button>
       {i > 0 && <button onClick={() => setI(i - 1)}>Previous step</button>}
     </div>
   </section>
 )

 return <><small>Home printing · {i+1} of {exchanges.length}</small><h3>{s.title}</h3><Room path={s.path} caption={s.line}/><p aria-live="polite">{s.why}</p><dl className="net-record"><dt>Wi-Fi link</dt><dd>{i?'Joined':'Disconnected'}</dd><dt>Laptop’s address</dt><dd>{i>=5?'192.168.1.20 confirmed':i>=3?'Offered, pending':'Unknown'}</dd><dt>Printer’s local label</dt><dd>{i>=7?'Saved in neighbor table':'Unknown'}</dd></dl><div className="net-controls"><button disabled={!i} onClick={()=>setI(i-1)}>Back</button><button className="primary" onClick={()=>setI((i+1)%exchanges.length)}>{s.action} →</button></div></>
}
