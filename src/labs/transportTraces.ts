import type { TraceEvent } from './TracePlayer'
import type { Scenario } from './localTraces'
import { receiveDatagram, tcpNextAck, tcpReceive } from './packetEngine'

function message(id:string,from:number,to:number,phase:string,label:string,protocol:string,detail:string,fields:string,stopped=false):TraceEvent {
  return {id,from,to,phase,label,protocol,detail,fields,stopped,visibility:from===to?'Local decision':'Simulated message'}
}
const peers:Scenario['actors']=[
  {name:'Client',address:'192.0.2.10',kind:'client'},
  {name:'Server',address:'203.0.113.80',kind:'server'},
]

export function tcpDataTrace(lost:boolean) {
  let buffered:number[]=[]
  const events:TraceEvent[]=[]
  function deliver(start:number,retry=false) {
    const nextBefore=tcpNextAck(buffered)
    buffered=tcpReceive(buffered,start,4)
    const next=tcpNextAck(buffered)
    const payload='Bytes '+start+'–'+(start+3)+'\nTCP Seq='+String(100+start)+' · Len=4'
    events.push(message((retry?'retry-':'data-')+start,0,1,retry?'Recover missing bytes':'Transfer data',
      retry?'Retransmit bytes 5–8':'Deliver bytes '+start+'–'+(start+3),'TCP',
      retry?'The sender retransmits the missing bytes after its timer expires in this example. The receiver can now join the buffered tail to the contiguous stream.'
        :start>nextBefore?'The receiver buffers the incoming bytes because an earlier range is still missing. It can only give the application contiguous data.'
        :'The receiver can now make this contiguous range available to the application.',payload))
    events.push(message((retry?'recovery-ack-':'ack-')+start,1,0,retry?'Recover missing bytes':'Transfer data',
      'ACK '+(100+next),'TCP',next===nextBefore?'The cumulative ACK stays at the first missing byte even though later bytes arrived.'
        :'The acknowledgment advances to the first byte the receiver still needs.',
      'ACK='+String(100+next)+'\nContiguous bytes available: '+(next-1)))
  }
  deliver(1)
  if(lost) {
    events.push(message('gap',0,0,'Transfer data','Bytes 5–8 lost','TCP','This segment does not reach the receiver. The next arriving segment will reveal the gap.',
      'TCP Seq=105 · Len=4\nReceiver still needs Seq=105',true))
  } else deliver(5)
  deliver(9)
  if(lost)deliver(5,true)
  return events
}

function udpTrace(closed:boolean) {
  const port=4000
  const datagram={id:1,port,bytes:12,ttl:32}
  const delivered=receiveDatagram(datagram,closed?[]:[4000])!==null
  const events=[
    message('udp-send',0,1,'Send a datagram','Send to UDP port 4000','UDP','The client sends one datagram containing a game update. UDP does not set up a connection first.',
      'Source port 51514 → destination port '+port+'\nPayload length 12 B'),
    message('socket-lookup',1,1,'Find the socket','Look up UDP port 4000','Socket lookup',
      delivered?'The host finds a bound socket for the destination port and can queue the datagram for the app.':'The host has no listening UDP socket for this port.',
      'UDP :4000 → '+(delivered?'game socket':'no match'),!delivered),
  ]
  return [...events,delivered?
    message('game-receives',1,2,'Deliver to the app','Game receives one datagram','UDP delivery',
      'The application reads this datagram with its message boundary intact. Any application-level acknowledgment would need to be defined by the app.',
      'Game socket queue → 12 B update'):
    message('port-unreachable',1,0,'Report the failure','ICMP Port Unreachable','ICMP',
      'In this example the host returns an ICMP error. UDP itself does not acknowledge or automatically retry the datagram. In practice the error can be filtered.',
      'IPv4 ICMP Type 3 · Code 3\nQuoted UDP destination port 4000')]
}

function closeTrace(halfClose:boolean) {
  const replyBytes=halfClose?4:0
  const events=[
    message('finish-client',0,1,'Close the client’s sending direction','Client sends FIN','TCP','The client has sent its last byte. It closes its sending direction and can still read from the connection. FIN consumes one sequence number.','FIN, ACK · Seq=101 Ack=501'),
    message('ack-client',1,0,'Acknowledge the FIN','Server acknowledges client FIN','TCP','The server has received end-of-stream from the client. The reverse direction is still open.','ACK · Seq=501 Ack=102'),
  ]
  if(halfClose)events.push(
    message('half-close-data',1,0,'Use the open direction','Server sends the final response','TCP','The server sends four more bytes after acknowledging the client’s FIN. The client’s FIN closed only the client-to-server stream.','Seq=501 Ack=102 · Len=4'),
    message('ack-response',0,1,'Use the open direction','Client acknowledges those bytes','TCP','The client can still send acknowledgments for received data even after closing its application’s sending direction.','ACK · Seq=102 Ack=505'),
  )
  return [...events,
    message('finish-server',1,0,'Close the server’s sending direction','Server sends FIN','TCP','The server now closes its sending direction. Each endpoint must signal the end of its own stream.','FIN, ACK · Seq='+(501+replyBytes)+' Ack=102'),
    message('final-ack',0,1,'Complete the shutdown','Client sends the final ACK','TCP','The active closer enters TIME-WAIT in this orderly exchange. It can acknowledge a retransmitted FIN if the last ACK was lost.','ACK · Seq=102 Ack='+(502+replyBytes)+'\nClient state: TIME-WAIT'),
  ]
}

function subnetTrace(narrow:boolean) {
  const prefix=narrow?25:24
  const hostOffset=20
  const targetOffset=140
  const rangeSize=2**(32-prefix)
  const directlyConnected=Math.floor(hostOffset/rangeSize)===Math.floor(targetOffset/rangeSize)
  const nextHop=directlyConnected?'192.168.1.140':'192.168.1.1'
  return [
    message('mask-lookup',0,0,'Check the destination','Compare the connected prefix','IPv4 route lookup',
      directlyConnected?'The printer falls within the connected prefix, so the laptop can send directly.'
        :'The printer lies outside the connected prefix. The laptop selects its default gateway as the first hop.',
      'Laptop 192.168.1.20/'+prefix+'\nConnected prefix 192.168.1.0/'+prefix+'\nPrinter 192.168.1.140\nNext hop '+nextHop),
    message('who-has-next',0,1,'Find the hardware address','Resolve the first hop','ARP',
      'ARP resolves the IPv4 address of the next hop on the local link. The same IP destination can lead to a different ARP target.',
      'Who has '+nextHop+'?\nEthernet destination ff:ff:ff:ff:ff:ff'),
    message('mac-next',directlyConnected?2:3,0,'Find the hardware address','Receive the ARP reply','ARP',
      'The device that owns the next-hop address replies with its own MAC address.',
      nextHop+' is at 02:00:00:00:00:'+(directlyConnected?'8c':'01')),
    message('first-hop',0,directlyConnected?2:3,'Send the local frame','Build the first Ethernet frame','IPv4 over Ethernet',
      directlyConnected?'The Ethernet and IPv4 destinations both identify the printer, using different kinds of address.'
        :'The Ethernet destination is the gateway. After receiving the frame, the gateway can route toward the printer. The IP destination remains the printer throughout.',
      'Ethernet destination 02:00:00:00:00:'+(directlyConnected?'8c':'01')+'\nIPv4 destination 192.168.1.140'),
  ]
}

function convergence(failure:boolean) {
  const destination='10.4.0.0/24'
  const paths=[{router:'R2',actor:1,cost:failure?Infinity:20},{router:'R3',actor:2,cost:30}]
  const [best]=paths.filter(path=>Number.isFinite(path.cost)).sort((a,b)=>a.cost-b.cost)
  const events=[
    message('initial-route',0,0,'Read the starting route','R1 initially forwards through R2','Route lookup',
      'In this simplified link-state network, the primary route through R2 has the lower total cost.',
      destination+' → R2\nCost 20'),
  ]
  if(failure)events.push(
    message('lost-link',1,1,'Detect changed topology','R2 loses its link to R4','Link-state change',
      'R2 detects that its onward link is down. The illustrated protocol then spreads that information.',
      'R2 → R4 unavailable',true),
    message('flood-change',1,0,'Distribute the change','R1 receives updated link state','Routing update',
      'The update describes the failed link. R1 installs the new topology information before recomputing its route.',
      'Advertising router R2\nLink to R4: down'),
  )
  return [...events,
    message('shortest-path',0,0,'Recompute the route','R1 compares available paths','Shortest-path calculation',
      'R1 selects the lowest-cost usable path to the destination prefix.',
      paths.map(path=>'Via '+path.router+': '+(Number.isFinite(path.cost)?path.cost:'unavailable')).join('\n')+'\nSelected next hop: '+best.router),
    message('forward-new',0,best.actor,'Forward after convergence','R1 sends through '+best.router,'IPv4',
      'The packet follows the new forwarding entry. The routing update and the forwarded packet are separate events.',
      'Destination prefix '+destination+'\nNext hop '+best.router+' · Cost '+best.cost),
    message('deliver-after-convergence',best.actor,3,'Reach R4','The packet reaches R4','IPv4',
      'The chosen intermediate router still has a link to R4. The trace ends when R4 receives the packet for its attached network.',
      'Path R1 → '+best.router+' → R4\nDestination prefix '+destination),
  ]
}

export const transportTraces:Record<string,Scenario>={
  udp:{title:'Find the app listening on a UDP port',options:['Port 4000 open','Port 4000 closed'],
    actors:[{name:'Client',address:'192.0.2.10',kind:'client'},{name:'Game host',address:'203.0.113.80',kind:'server'},{name:'Game app',kind:'server'}],events:udpTrace},
  'tcp-close':{title:'Follow the two directions of a TCP close',options:['Orderly close','Server sends after client FIN'],actors:peers,events:closeTrace},
  'ip-subnets':{title:'Choose between a direct frame and a gateway',options:['Laptop uses /24','Laptop uses /25'],actors:[
    {name:'Laptop',address:'192.168.1.20',kind:'client'},{name:'LAN broadcast',kind:'router'},
    {name:'Printer',address:'192.168.1.140',kind:'server'},{name:'Gateway',address:'192.168.1.1',kind:'router'}],events:subnetTrace},
  'route-learning':{title:'See how a link failure changes the next hop',options:['Primary path works','Primary link fails'],actors:[
    {name:'R1',kind:'router'},{name:'R2',kind:'router'},{name:'R3',kind:'router'},{name:'R4',address:'10.4.0.0/24',kind:'router'}],events:convergence},
}
