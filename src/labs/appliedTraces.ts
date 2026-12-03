import type { TraceActor, TraceEvent } from './TracePlayer'
import type { Scenario } from './localTraces'
import { emptyLink, tickLink } from './packetEngine'

function record(id:string,from:number,to:number,phase:string,label:string,protocol:string,detail:string,fields:string,stopped=false):TraceEvent {
  return {id,from,to,phase,label,protocol,detail,fields,stopped,visibility:from===to?'Local decision':'Simulated exchange'}
}

const laptop:TraceActor={name:'Laptop',address:'192.168.1.20',kind:'client'}
const home:TraceActor={name:'Home gateway',address:'192.168.1.1',kind:'router'}
const shop:TraceActor={name:'Shop server',address:'203.0.113.80',kind:'server'}
const printer:TraceActor={name:'Printer',address:'192.168.1.45',kind:'server'}

function homeNetwork(disconnected:boolean) {
  const receives=[
    record('same-lan',0,2,'Print on the LAN','Laptop sends to the switch in the home gateway','Ethernet',
      'The home box has both a local switch and an internet-facing router. The laptop knows the printer’s hardware address in this example. It puts that address on the frame and sends it to the home box.', 'Destination IP 192.168.1.45\nLocal hardware destination: printer'),
    record('printer-receives-lan',2,1,'Print on the LAN','The home switch forwards the print data to the printer','Ethernet',
      'The local switch inside the home box uses the hardware address to find the printer’s cable. The internet-facing connection is not part of that path.', 'Receiving device: printer\nInternet uplink not used'),
    record('print-reply',1,0,'Print on the LAN','Printer accepts the job','Print service',
      'The printer replies on the LAN. The job can work even when the gateway’s internet uplink is down.', 'Path: local network only\nInternet needed: no'),
    record('choose-gateway',0,2,'Visit the shop','Send the remote request to the gateway','IPv4',
      'The server’s address is outside the laptop’s local prefix. The first frame goes to the gateway while the packet names the server.', 'Frame: gateway\nPacket destination 203.0.113.80'),
  ]
  return disconnected ? [...receives,record('uplink',2,2,'Check the uplink','Internet uplink is down','Interface state',
    'The gateway receives the local frame. It cannot send the packet over its disconnected upstream link, and this example has no backup route.', 'LAN: up\nInternet uplink: down',true)] : [...receives,
    record('uplink',2,3,'Forward upstream','Gateway forwards the remote packet','IPv4',
      'The gateway sends toward the internet. Several intermediate hops can exist. This diagram groups those hops into one path.','Internet uplink: up\nFinal destination: shop server'),
    record('remote-reply',3,0,'Receive the reply','Shop response returns','HTTP','The server replies over the routed path. Both the local and remote exchanges succeed in this run.','HTTP 200\nPath: through gateway and internet')]
}

function linkDelay(faster:boolean) {
  const speed=faster?10:1
  const serialization=80000/(speed*1000)
  const propagation=200/200000*1000
  return [
    record('first-bit',0,0,'Start transmitting','Sender puts the first bit on the link','Link timing','This simplified link sends one 10 kB frame without a queue.', 'Frame: 80,000 bits\nLine rate '+speed+' Mb/s\nTime 0 ms'),
    record('last-bit-launch',0,0,'Serialize the frame','Sender finishes putting bits on the link','Link timing','Divide the number of bits by the bit rate. A faster rate reduces this time.', '80,000 bits ÷ '+speed+' Mb/s = '+serialization+' ms'),
    record('last-bit-arrival',0,1,'Propagate the signal','The last bit reaches the receiver','Link timing','The last bit still has to cross the link. Changing the bit rate leaves this propagation time unchanged in the model.', 'Distance 200 km\nPropagation '+propagation+' ms\nLast bit arrives at '+(serialization+propagation)+' ms'),
  ]
}

function queues(burst:boolean) {
  let state=emptyLink()
  return (burst?[6,6,6,0]:[3,3,3,0]).flatMap((arrivals,index)=>{
    const waiting=state.queue.map(packet=>packet.id)
    const next=tickLink(state,arrivals,4,4)
    const dropped=next.dropped-state.dropped
    const served=next.received.slice(state.received.length).map(packet=>packet.id)
    state=next
    return [
      record('queue-'+index,0,1,index===3?'Drain the queue':'Serve the link','Tick '+(index+1)+' · '+arrivals+' arrivals','Queue state',
        'Existing queued packets get served first. New arrivals and queued packets compete for four transmission slots this tick.',
        'Waiting before arrival: '+(waiting.join(', ')||'none')+'\nArrivals: '+arrivals+'\nCapacity: 4 packets/tick'),
      record('service-'+index,1,served.length?2:1,index===3?'Drain the queue':'Serve the link','Tick '+(index+1)+' · '+served.length+' sent','Queue state',
        dropped?'The link sent what it could. The buffer filled, and excess packets were dropped.'
          :'The link serves the head of the queue. Packets that wait take longer to arrive than packets served immediately.',
        'Sent IDs: '+(served.join(', ')||'none')+'\nStill queued: '+(next.queue.map(packet=>packet.id).join(', ')||'none')+'\nDropped this tick: '+dropped),
    ]
  })
}

function wrappers(expires:boolean) {
  const ttl=expires?1:2
  const events=[
    record('app-photo',0,0,'Wrap at the sender','App prepares the photo bytes','Application data','The sender has photo bytes for an already-open TCP connection in this simplified example.','Payload: photo bytes\nTransport: TCP'),
    record('add-headers',0,0,'Wrap at the sender','Add TCP and IP headers','TCP over IPv4','TCP labels the stream with its ports and sequence range. IP names the final destination and carries a hop budget.',
      'TCP source 51514 → destination 443\nIPv4 destination 203.0.113.80\nTTL '+ttl),
    record('first-wrapper',0,1,'Cross the first link','Build an Ethernet frame for the gateway','Ethernet','The laptop already knows the gateway’s MAC address. That address is for this link. The packet inside still names the server.',
      'Ethernet destination: gateway MAC\nIPv4 destination: 203.0.113.80'),
  ]
  if(expires)return [...events,
    record('drop-wrapper',1,1,'Check the hop budget','The original packet stops at the gateway','IPv4',
      'The gateway checks the packet’s remaining hop count. Forwarding would reduce it to zero, so the gateway drops the original packet and does not make a new frame for the server.',
      'Incoming TTL 1\nOriginal packet discarded',true),
    record('expired-wrapper',1,0,'Check the hop budget','Router returns ICMP Time Exceeded','ICMP','The gateway sends a separate error message back to the laptop. This is not the original photo packet.',
    'No outgoing data frame\nICMP Type 11 · Code 0')]
  return [...events,
    record('next-wrapper',1,2,'Cross the next link','Router replaces the Ethernet wrapper','Ethernet','The router decrements TTL and builds a new frame for the outgoing link. This topology puts the server directly on that link.',
      'Ethernet destination: server MAC\nIPv4 destination: 203.0.113.80\nTTL 1'),
    record('unwrap-photo',2,2,'Read at the receiver','Receiver delivers the bytes upward','TCP stream','The server processes the frame and packet headers, then TCP supplies in-order bytes to the receiving application.',
      'Ethernet → IPv4 → TCP → app')]
}

function allocation(overlap:boolean) {
  const staff={start:0,end:127}, guestStart=overlap?64:128, guestEnd=guestStart+63
  const commonStart=Math.max(staff.start,guestStart)
  const commonEnd=Math.min(staff.end,guestEnd)
  const conflicts=commonStart<=commonEnd
  return [
    record('read-blocks',0,0,'Expand the prefixes','Expand staff and guest address blocks','IPv4 allocation',
      'Compare complete address ranges, including reserved network and broadcast addresses. The example assumes both networks belong to the same routing domain.',
      'Staff: 192.168.1.0/25 · .0–.127\nGuest: 192.168.1.'+guestStart+'/26 · .'+guestStart+'–.'+guestEnd),
    record('allocation-check',0,0,'Find intersections','Compare the two ranges','IPv4 allocation',
      conflicts?'Both teams would claim addresses in the intersection. Choose a separate guest block before assigning host addresses.':'The prefixes are adjacent and disjoint. Each can be used for a separate subnet.',
      conflicts?'Overlap .'+commonStart+'–.'+commonEnd:'No shared addresses',conflicts),
    ...(conflicts?[]:[record('reserve-hosts',0,0,'Assign host ranges','Reserve the subnet boundaries','IPv4 allocation',
      'Keep each subnet’s network and broadcast addresses out of its host pool. An IPv6 LAN commonly uses a separate /64 and has no broadcast address.',
      'Staff hosts .1–.126\nGuest hosts .'+(guestStart+1)+'–.'+(guestEnd-1))]),
  ]
}

function playout(largerBuffer:boolean) {
  const arrival=140, deadline=largerBuffer?160:100
  const missed=arrival>deadline
  return [
    record('audio-send',0,0,'Send audio','Sender emits audio frame 12','Media packet','A live call gives each frame a scheduled playout time. The receiver can only play a frame if it is available by then.',
      'Frame 12\nScheduled playout '+deadline+' ms'),
    ...(missed?[
      record('playout-decision',1,1,'Choose output','Playout deadline passes without frame 12','Playback buffer','The receiver continues the timeline. It may conceal the missing audio, depending on the codec.', 'Deadline reached at '+deadline+' ms\nFrame absent',true),
      record('audio-arrival',0,1,'Receive late audio','Frame 12 arrives too late','Media packet','The old playback slot has passed. Keeping the late frame cannot put it back into that slot.', 'Arrival '+arrival+' ms'),
    ]:[
      record('audio-arrival',0,1,'Buffer audio','Frame 12 arrives before its deadline','Media packet','The receiver holds the frame until the scheduled slot.', 'Arrival '+arrival+' ms\nDeadline '+deadline+' ms'),
      record('playout-decision',1,1,'Choose output','Frame 12 plays on schedule','Playback buffer','The longer buffer avoids a gap here and adds 60 ms to the scheduled playout time.', 'Played at '+deadline+' ms'),
    ]),
  ]
}

function loadBalancer(unhealthy:boolean) {
  return [
    record('probe',1,2,'Probe the back end','Load balancer sends a health check','HTTP','The balancer connects separately to the private service. This example assumes that TCP succeeds and varies the HTTP probe path.',
      'Backend port 8080\nGET '+(unhealthy?'/wrong':'/health')),
    record('probe-reply',2,1,'Record health','Private service replies to the probe','HTTP',
      unhealthy?'The private service is reachable, but this route returns 404. The simplified policy marks the only target unhealthy after this probe.'
        :'The configured route returns 200, so the target can accept traffic in this example.', 'HTTP '+(unhealthy?'404\nEligible targets: 0':'200\nEligible targets: 1')),
    record('incoming-web',0,1,'Receive user traffic','Browser requests the orders page','HTTPS','The public load balancer receives the browser request and decides whether a backend is eligible.',
      'Public port 443\nGET /orders'),
    ...(unhealthy?[record('edge-503',1,0,'Return the result','Load balancer returns 503','HTTP',
      'The browser can reach the balancer. Under this policy there is no healthy target, so the balancer itself returns the error.',
      'HTTP 503\nGenerated by: load balancer',true)]:[
      record('send-backend',1,2,'Forward to target','Balancer forwards to the private service','HTTP','The request travels over a separate backend connection to port 8080.', 'GET /orders\nPrivate backend port 8080'),
      record('backend-response',2,1,'Return the result','Private service returns the order list','HTTP','The backend response returns to the load balancer before reaching the browser.', 'HTTP 200'),
      record('edge-200',1,0,'Return the result','Browser gets the order list','HTTPS','The user-facing connection carries the response back to the browser.', 'HTTP 200'),
    ]),
  ]
}

function timings(slowBody:boolean) {
  const resource=slowBody?'hero.svg':'orders.json'
  const wait=slowBody?40:800, body=slowBody?800:40
  return [
    record('resource-request',0,1,'Send the request','Browser requests '+resource,'HTTP','This trace starts when the request is sent. The connection is already open in both illustrative runs.',
      'GET /'+resource+'\nRequest start: 0 ms'),
    record('receive-headers',1,0,'Wait for response','Response headers arrive','HTTP timing','The wait ends when the first response bytes arrive. In a real trace it can include network travel and time spent at the server.',
      'Modeled wait for response: '+wait+' ms'),
    record('receive-body',1,0,'Download the body','Browser receives the last body byte','HTTP timing',
      slowBody?'The headers arrived quickly. The response body accounts for most of the total time.':'The response body arrives quickly once the response starts. Most of the total happened before the body download.',
      'Modeled body download: '+body+' ms\nModeled total: '+(wait+body)+' ms'),
    record('timing-conclusion',0,0,'Compare the measurements','Locate the slow part','Timing comparison',
      'Both examples take 840 ms. The longest phase indicates which part of the request deserves investigation. The network inspector below lets you make real fixture requests and inspect measured timing.',
      'Wait '+wait+' ms\nBody '+body+' ms'),
  ]
}

const router:TraceActor={name:'Router',kind:'router'}
const receiver:TraceActor={name:'Receiver',kind:'server'}
const sender:TraceActor={name:'Sender',kind:'client'}
const browser:TraceActor={name:'Browser',kind:'client'}
export const appliedTraces:Record<string,Scenario>={
  'network-basics':{title:'Compare local and internet delivery',options:['Uplink connected','Uplink disconnected'],actors:[laptop,printer,home,shop],events:homeNetwork},
  'link-performance':{title:'Separate serialization from propagation',options:['1 Mb/s link','10 Mb/s link'],actors:[sender,receiver],events:linkDelay},
  'queues-and-jitter':{title:'Follow a burst through a finite queue',options:['Three arrivals per tick','Six arrivals per tick'],actors:[sender,router,receiver],events:queues},
  'network-layers':{title:'Follow the wrappers around a photo',options:['Start with TTL 2','Start with TTL 1'],actors:[laptop,home,shop],events:wrappers},
  'address-planning':{title:'Check whether two IPv4 allocations overlap',options:['Guest starts at .64','Guest starts at .128'],actors:[{name:'Subnet planner',kind:'client'}],events:alternate=>allocation(!alternate)},
  'app-patterns':{title:'Follow a late frame in a live call',options:['100 ms buffer','160 ms buffer'],actors:[sender,receiver],events:playout},
  'cloud-networking':{title:'Trace a request through a load balancer',options:['Healthy target','Wrong health-check path'],actors:[browser,{name:'Load balancer',kind:'router'},{name:'Private service',kind:'server'}],events:loadBalancer},
  troubleshooting:{title:'Find which part of a response took the time',options:['Slow server response','Slow body download'],actors:[browser,shop],events:timings},
}
