import type { TraceActor, TraceEvent } from './TracePlayer'

export type Scenario = {actors:TraceActor[];title:string;options:[string,string];events:(alternate:boolean)=>TraceEvent[]}

const dhcp = (from:number,to:number,label:string,phase:string,detail:string,fields:string):TraceEvent =>
  ({from,to,label,phase,detail,fields,protocol:'DHCP',visibility:'Visible in this example'})

function dhcpEvents(silent:boolean):TraceEvent[] {
  const discover=dhcp(0,1,'DHCPDISCOVER','Discover',
    'The laptop can send local frames but does not yet have an IPv4 address or know a DHCP server. It broadcasts a request on the local network.',
    'IPv4 0.0.0.0 → 255.255.255.255\nUDP 68 → 67\nxid 0x41ac0021\nOption 53: Discover')
  if(silent)return [discover,{from:0,to:0,label:'No offer before timeout',phase:'Wait for offer',
    detail:'No server responds in this scenario. The laptop can still have a working Wi-Fi connection, but it has no lease from this exchange. It can retry discovery.',
    protocol:'Client timer',visibility:'No packet',stopped:true}]
  return [discover,
    dhcp(1,0,'DHCPOFFER','Offer','The server offers an address. The client has not committed to that offer and should wait for the acknowledgment before using the address.',
      'UDP 67 → 68\nxid 0x41ac0021\nyiaddr 192.168.1.20\nOption 54: 192.168.1.1 (server)'),
    dhcp(0,1,'DHCPREQUEST','Request','The laptop broadcasts which address and server it selected. Other DHCP servers on the link can see that their offers were not selected.',
      'IPv4 0.0.0.0 → 255.255.255.255\nUDP 68 → 67\nxid 0x41ac0021\nOption 50: 192.168.1.20\nOption 54: 192.168.1.1'),
    dhcp(1,0,'DHCPACK','Acknowledge','The server confirms the lease and supplies settings. The laptop now has an address to configure, a subnet mask, a gateway, and a resolver address.',
      'UDP 67 → 68\nxid 0x41ac0021\nyiaddr 192.168.1.20\nMask 255.255.255.0\nRouter 192.168.1.1\nDNS 192.168.1.1\nLease 3600 s'),
  ]
}

const macA='02:00:00:00:00:0a', macB='02:00:00:00:00:0b', macC='02:00:00:00:00:0c'

function ethernetEvents(warm:boolean):TraceEvent[] {
  const learned=new Map<string,number>(warm?[[macB,2]]:[])
  const events:TraceEvent[]=[]
  function send(port:number,source:string,destination:string,phase:string,id:string) {
    learned.set(source,port)
    const known=learned.get(destination)
    const targets=known===undefined ? [1,2,3].filter(item=>item!==port) : [known].filter(item=>item!==port)
    const actor=(input:number)=>input===1?0:input
    const addresses='Source MAC '+source+'\nDestination MAC '+destination
    events.push({id:id+'-ingress',from:actor(port),to:1,label:'Learn source on port '+port,phase,protocol:'Ethernet',visibility:'Ingress frame',
      detail:'The switch records the source MAC on the ingress port and then looks up the destination MAC in its table.',
      fields:addresses+'\nLearned table: '+Array.from(learned,([mac,p])=>mac+' → port '+p).join(', ')})
    for(const target of targets)events.push({id:id+'-port-'+target,from:1,to:actor(target),label:(known===undefined?'Flood to port ':'Forward to port ')+target,
      phase,protocol:'Ethernet',visibility:'Egress frame',
      detail:known!==undefined?'The destination MAC is known, so the switch sends only to the learned port.'
        :'The destination is unknown. This is a copy on another port in the same VLAN. The destination MAC remains unchanged.',
      fields:addresses+'\nIngress port '+port+'\nEgress port '+target})
  }
  send(1,macA,macB,'A sends to B','first-send')
  send(2,macB,macA,'B replies','reply')
  send(1,macA,macB,'A sends again','repeat-send')
  return events
}

export const localTraces: Record<string,Scenario> = {
  'join-network': {title:'How a laptop gets an IPv4 lease',options:['DHCP server responds','No DHCP offer'],
    actors:[{name:'Laptop',address:'No IPv4 address initially',kind:'client'},{name:'DHCP server',address:'192.168.1.1',kind:'server'}],events:dhcpEvents},
  'local-ethernet':{title:'How a switch learns where to send a frame',options:['Empty MAC table','B already learned'],
    actors:[{name:'Host A · port 1',address:macA,kind:'client'},{name:'Switch',kind:'router'},{name:'Host B · port 2',address:macB,kind:'client'},{name:'Host C · port 3',address:macC,kind:'client'}],
    events:ethernetEvents},
}
