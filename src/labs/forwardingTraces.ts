import type { TraceActor, TraceEvent } from './TracePlayer'
import type { Scenario } from './localTraces'
import { captureGateway, laptop, publicSocket, server } from './gateway'
import { forwardPacket, matchingRoutes } from './packetEngine'

const item=(id:string,from:number,to:number,phase:string,label:string,protocol:string,visibility:string,detail:string,fields:string,stopped=false):TraceEvent=>
  ({id,from,to,phase,label,protocol,visibility,detail,fields,stopped})

const arpActors:TraceActor[]=[
  {name:'Laptop',address:'192.168.1.20',kind:'client'},
  {name:'LAN broadcast',address:'ff:ff:ff:ff:ff:ff',kind:'router'},
  {name:'Printer',address:'192.168.1.45',kind:'server'},
]
const laptopMac='02:00:00:00:00:20'
const printerMac='02:00:00:00:00:45'
function arpTrace(offline:boolean) {
  const request=item('arp-request',0,1,'Resolve the printer','ARP request','ARP','Broadcast',
    'The laptop already knows the printer’s IPv4 address. It needs the printer’s hardware address to send an Ethernet frame directly on this LAN.',
    'Ethernet destination ff:ff:ff:ff:ff:ff\nWho has 192.168.1.45? Tell 192.168.1.20\nSender MAC '+laptopMac)
  if(offline)return [request,item('arp-timeout',0,0,'Wait for a reply','Neighbor lookup times out','ARP timer','No frame',
    'The printer is disconnected. After retries, the laptop still has no destination hardware address and cannot send the pending frame directly.',
    'Neighbor 192.168.1.45 · unresolved',true)]
  return [request,
    item('arp-reply',2,0,'Learn the address','ARP reply','ARP','Unicast',
      'The printer responds with its MAC address. The laptop can cache the mapping and use it for later frames.',
      '192.168.1.45 is at '+printerMac+'\nEthernet destination '+laptopMac),
    item('print-frame',0,2,'Send the frame','Print data leaves the laptop','IPv4','Unicast frame',
      'The laptop sends the first frame toward the printer’s MAC. The IPv4 destination remains the printer’s IP.',
      'Ethernet destination '+printerMac+'\nIPv4 destination 192.168.1.45'),
  ]
}

export const routeDestination='10.12.4.7'
const destination=routeDestination
const routingActors:TraceActor[]=[
  {name:'Sender',address:'192.0.2.10',kind:'client'},
  {name:'Entry router',kind:'router'},
  {name:'Lab router',kind:'router'},
  {name:'Office router',kind:'router'},
  {name:'Lab server',address:destination,kind:'server'},
]
export const ipv4Links = [[0,1],[1,2],[1,3],[2,4],[3,4]] as const

export function routeTrace(withdrawn:boolean) {
  const matches=matchingRoutes(destination,!withdrawn)
  const [winner]=matches
  const next=winner.mask===24?2:3
  return [
    item('route-ingress',0,1,'Send','Sender sends to the entry router','IPv4','First link',
      'The sender and server are on different networks. The sender hands the packet to its entry router. The entry router has not chosen a path yet.',
      'Final destination '+destination+'\nTTL 3 · Size 1200 B'),
    item('longest-prefix',1,1,'Choose a route','Entry router chooses '+winner.next,'Route lookup','Local decision',
      withdrawn?'The lab-specific route is absent. The broader office route still covers this server address, so the entry router chooses the Office router from the start.':
        'Both the broader office route and the lab-specific route cover this address. The /24 describes a smaller range than the /16, so the entry router chooses the Lab router.',
      'Destination '+destination+'\n'+matches.map((route,i)=>route.network+'/'+route.mask+' → '+route.next+(i===0?' · selected':'')).join('\n')),
    item('forward-route',1,next,'Forward','Packet reaches the '+winner.next,'IPv4','Second link',
      'The entry router sends directly to the '+winner.next+'. The other branch gets no copy. The packet still names the Lab server.',
      'Next hop '+winner.next+'\nDestination '+destination+'\n'+forwardPacket(destination,3,1200,!withdrawn).result),
    item('route-delivery',next,4,'Deliver','Lab server receives the packet','IPv4','Server link',
      'Both branch routers have a working connection to the Lab server’s subnet in this example. The '+winner.next+' sends the last frame to the server. This run ends with packet delivery.',
      'Observed at Lab server '+destination+'\nTTL 1 · Size 1200 B'),
  ]
}
function mtuTrace(fits:boolean) {
  const bytes=fits?1200:1400
  const next=forwardPacket(destination,3,bytes,true)
  const mtu=next.route?.mtu ?? 1280
  const events=[
    item('size-ingress',0,1,'Receive','IPv4 packet arrives','IPv4','Ingress packet',
      'The sender set Don’t Fragment. The outgoing link can carry only '+mtu+' bytes per packet.',
      'Destination '+destination+'\nTotal IPv4 length '+bytes+' B\nDF set'),
    item('check-mtu',1,1,'Check size','Compare with the next-hop MTU','IPv4','Router decision',
      fits?'The packet fits the selected link. The router can forward it.':'The packet is larger than the link allows. DF prevents the router from fragmenting it, so it drops this packet.',
      bytes+' B vs '+mtu+' B\n'+next.result,!fits),
  ]
  if(!fits) events.push(
    item('fragmentation-needed',1,0,'Report the drop','ICMP Fragmentation Needed','ICMP','Error reply',
      'The router reports the size limit to the sender. The ICMP response does not carry the original application data to its destination.',
      'Type 3 · Code 4\nNext-hop MTU '+mtu+' B'),
    item('smaller-retry',0,1,'Retry','Sender retries with a smaller packet','IPv4','Ingress packet',
      'The sender uses the size information to send a smaller packet. In this example it reduces the total IP length to the advertised limit.',
      'Destination '+destination+'\nTotal IPv4 length '+mtu+' B\nDF set'),
  )
  events.push(item('forward-fitting',1,2,'Forward','Packet crosses the smaller link','IPv4','Egress packet',
    'The outgoing packet fits the link. Its destination address is unchanged and its hop budget is one lower.',
    'Destination '+destination+'\nTotal IPv4 length '+(fits?bytes:mtu)+' B\nTTL 2'))
  return events
}

const natActors:TraceActor[]=[
  {name:'Laptop',address:laptop,kind:'client'},
  {name:'Gateway',address:publicSocket,kind:'router'},
  {name:'Shop server',address:server,kind:'server'},
]
function natTrace(expired:boolean) {
  const capture=captureGateway(expired?'no-mapping':'allow')
  const events=capture.packets.map((packet,i)=>{
    const [from,to]=packet.at==='LAN'?(packet.direction==='In'?[0,1]:[1,0]):(packet.direction==='In'?[2,1]:[1,2])
    return item('nat-'+i,from,to,i<2?'Outbound translation':i<4?'Return translation':'Finish TCP handshake',
      [ 'Private SYN arrives','Source address and port rewritten','Server replies to public endpoint','Reply restored to private endpoint','Laptop acknowledges','Gateway forwards ACK' ][i],
      'TCP',packet.at+' '+packet.direction,
      ['The gateway receives the outbound SYN on its LAN side.','The gateway sends the SYN with the public source and stores a reverse mapping.',
        'The server replies to the public address and port it observed.','The gateway uses the existing mapping to restore the laptop as the destination. The lab permits this reply.',
        'The laptop sends the final acknowledgment.','The gateway translates the outbound ACK using the same mapping.'][i],
      packet.flag+'\nSource '+packet.from+'\nDestination '+packet.to)
  })
  if(!capture.mapping)events.push(item('nat-miss',1,1,'Return translation','Reverse mapping missing','NAT','Gateway decision',
    'The mapping expired in this scenario. The reply reached the WAN interface, but the gateway cannot determine which private address and port should receive it.',
    'Lookup '+publicSocket+'\nLAN copy: none',true))
  return events
}

export const forwardingTraces:Record<string,Scenario>={
  'local-delivery-lab':{title:'Find the printer on the local network',options:['Printer replies','Printer disconnected'],actors:arpActors,events:arpTrace},
  ip:{title:'Send one packet along two possible routes',options:['Direct Lab route installed','Direct Lab route withdrawn'],actors:routingActors,events:routeTrace},
  'forwarding-and-mtu':{title:'Follow fragmentation-needed feedback',options:['1400-byte packet','1200-byte packet'],actors:routingActors.slice(0,3),events:mtuTrace},
  'network-boundaries':{title:'Compare both sides of a NAT gateway',options:['Mapping active','Mapping expired before reply'],actors:natActors,events:natTrace},
}
