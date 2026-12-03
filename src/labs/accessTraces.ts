import type { TraceEvent } from './TracePlayer'
import type { Scenario } from './localTraces'

function event(id:string,from:number,to:number,phase:string,label:string,protocol:string,detail:string,fields:string,stopped=false):TraceEvent {
  return {id,from,to,phase,label,protocol,detail,fields,stopped,visibility:from===to?'Local decision':'Simulated message'}
}

function airtime(interference:boolean) {
  const frame='Transmitter: Laptop\nReceiver: AP\nSequence number: 41'
  const events=[
    event('channel-busy',2,1,'Share airtime','Another device occupies the channel','802.11','A nearby device is transmitting on the same channel. The laptop waits, even though there is traffic ready to send.','Channel 36\nLaptop backoff: paused'),
    event('backoff',0,0,'Share airtime','Laptop resumes its countdown','802.11 MAC','After the channel is idle for the required interval, the remaining backoff slots count down. When the counter reaches zero the laptop can try to transmit.','Channel idle\nBackoff slots remaining: 2 → 0'),
    event('first-frame',0,1,'Send a frame','Laptop sends data','802.11','The access point should acknowledge a correctly received unicast frame. Look for what the sender observes next.',frame+'\nRetry bit: 0'),
  ]
  if(interference)events.push(
    event('ack-timeout',0,0,'Recover','ACK timeout','802.11 MAC','The first data frame is corrupted by interference in this example. The laptop only knows that no acknowledgment arrived, so it goes through contention again.',frame+'\nACK received: no',true),
    event('retry-frame',0,1,'Recover','Laptop retries the same frame','802.11','This attempt uses more airtime. It carries the same sequence number, so it represents a retry of the old data.',frame+'\nRetry bit: 1'),
  )
  events.push(event('ap-ack',1,0,'Confirm delivery','AP acknowledges the frame','802.11','The acknowledgment tells the laptop that this link-layer delivery succeeded.', 'ACK receiver: Laptop\nFrame 41 acknowledged'))
  return events
}

function roaming(stay:boolean) {
  const events=[
    event('old-link',0,1,'Current connection','Laptop sends through AP A','802.11','The client is associated with AP A. As it moves away, the measured signal weakens.','SSID Office\nCurrent AP A\nRSSI falls to −79 dBm'),
    event('candidate',2,0,'Find a candidate','AP B is discovered','802.11','The laptop finds AP B advertising the same network. Client policy decides whether the signal improvement is worth changing access points.', 'SSID Office\nAP B: '+(stay?'−77':'−55')+' dBm'),
  ]
  if(stay)return [...events,event('remain',0,0,'Choose an AP','Laptop keeps AP A','Client decision','AP B offers only a small improvement in this case, so the modeled client keeps its current association. Vendor policies vary.', 'Gain: 2 dB\nExample minimum gain: 10 dB\nCurrent AP: A')]
  return [...events,
    event('reassociate',0,2,'Change association','Reassociation request','802.11','The laptop requests reassociation with the stronger candidate. AP B is part of the same campus network in this scenario.','Current AP: A\nRequested AP: B'),
    event('reassociate-ok',2,0,'Change association','Reassociation accepted','802.11','The new access point accepts the reassociation. The protected link must also finish its security setup before this example sends application data.','Status code: success\nSecurity exchange omitted'),
    event('secure-new-link',0,2,'Make the new link usable','Laptop and AP B finish securing the Wi-Fi link','Wi-Fi security',
      'Joining the new access point sets up the link. Before sending ordinary data, the laptop and AP finish establishing the keys that protect their Wi-Fi frames. The lab groups that security exchange into this step.',
      'AP B accepts protected data after setup'),
    event('resume-data',0,2,'Resume traffic','Data resumes through AP B','802.11','Once the new link is ready, the laptop sends its next frame through AP B. Both access points bridge to the same VLAN here, so the laptop keeps its IPv4 address.','Current AP: B\nVLAN: 20\nIPv4: 192.168.20.25'),
  ]
}

function vlan(blocked:boolean) {
  const events=[
    event('access-in',0,1,'Classify ingress','Guest frame arrives untagged','Ethernet','The left switch maps the guest’s untagged access-port traffic to VLAN 20.', 'Ingress: access port\nAccess VLAN: 20\nWire tag: none'),
    event('trunk-check',1,1,'Check the trunk','Check whether VLAN 20 is allowed','Switch decision',
      blocked?'The sending switch excludes VLAN 20 on its trunk. The guest frame stops at this port and does not reach the far switch.':'The trunk permits VLAN 20 and is forwarding. The switch can put the guest frame on this link.',
      'Allowed VLANs: '+(blocked?'10':'10, 20')+'\nSpanning-tree state: forwarding',blocked),
  ]
  if(blocked)return events
  return [...events,
    event('tagged-link',1,2,'Cross the trunk','Send with an 802.1Q tag','802.1Q','The tag tells the next switch that this frame belongs to VLAN 20. This example uses a tagged guest VLAN on the trunk.','Egress: trunk port\nVLAN ID: 20\nDestination MAC: unchanged'),
    event('access-out',2,3,'Deliver','Send an untagged frame to the gateway','Ethernet','The far switch sends the frame on its VLAN 20 access port. The gateway receives an ordinary untagged Ethernet frame.','Egress: VLAN 20 access port\nWire tag: none'),
  ]
}

function neighborDiscovery(noDefault:boolean) {
  const events=[
    event('rs',0,1,'Discover the router','Router Solicitation','ICMPv6','The laptop starts with a link-local address and asks local routers to advertise their settings.','Type 133\nSource fe80::20 → ff02::2 (all routers)'),
    event('ra',1,0,'Read the advertisement','Router Advertisement','ICMPv6','The prefix allows the laptop to form an address. The separate router-lifetime field tells it whether to use this router as a default gateway.','Type 134\nPrefix 2001:db8:1::/64\nAutonomous flag: 1\nRouter lifetime: '+(noDefault?'0':'1800')+' s'),
    event('dad',0,2,'Check the new address','Duplicate Address Detection','ICMPv6','The laptop sends a Neighbor Solicitation for its own tentative address using the unspecified source. This example has no conflicts, so the address becomes usable.', 'Type 135\nSource ::\nDestination ff02::1:ff00:20\nTarget 2001:db8:1::20'),
    event('address-ready',0,0,'Install configuration','Laptop records its address and default route','IPv6 configuration',
      noDefault?'The host can use its new address on this link. The zero router lifetime means this router does not become its default route.':'The host can use its new address and installs a default route through the router’s link-local address.', 'Address: 2001:db8:1::20/64\nDefault route: '+(noDefault?'none':'::/0 via fe80::1')),
  ]
  if(noDefault)return [...events,event('no-route',0,0,'Try a remote destination','No route to the remote server','IPv6 route lookup','The link-local portion of the network is still reachable. The remote packet cannot leave because this example has no other matching route.','Destination 2001:db8:2::80\nDefault router: none',true)]
  return [...events,event('forward-v6',0,1,'Try a remote destination','Send IPv6 traffic to the gateway','IPv6','The next hop is the default router. The IPv6 destination still names the remote server. In this example the laptop already learned the router’s link-layer address from its advertisement.','Next hop fe80::1\nDestination 2001:db8:2::80'),
    event('deliver-v6',1,3,'Deliver off the local network','Router forwards the packet to the server','IPv6',
      'The gateway received the packet because it was the next hop. It forwards it onto the separate network holding the remote server. The destination IP has identified that server throughout.',
      'Server receives traffic for 2001:db8:2::80')]
}

export const accessTraces:Record<string,Scenario>={
  'wireless-access':{title:'Read a Wi-Fi frame and its retry',options:['Frame acknowledged','First frame corrupted'],
    actors:[{name:'Laptop',kind:'client'},{name:'Access point',kind:'router'},{name:'Nearby device',kind:'client'}],events:airtime},
  'wireless-mobility':{title:'Follow a laptop between access points',options:['Better nearby AP','Similar signal'],actors:[
    {name:'Laptop',kind:'client'},{name:'AP A',kind:'router'},{name:'AP B',kind:'router'}],events:roaming},
  'vlans-and-loops':{title:'Follow VLAN 20 over a trunk',options:['VLAN 20 allowed','VLAN 20 excluded'],actors:[
    {name:'Guest device',kind:'client'},{name:'Switch 1',kind:'router'},{name:'Switch 2',kind:'router'},{name:'Guest gateway',kind:'router'}],events:vlan},
  'ipv6-neighbor-discovery':{title:'Join a link using IPv6 Neighbor Discovery',options:['Default router advertised','Zero router lifetime'],actors:[
    {name:'Laptop',address:'fe80::20',kind:'client'},{name:'Router',address:'fe80::1',kind:'router'},{name:'Local multicast group',address:'ff02::1:ff00:20',kind:'server'},{name:'Remote server',address:'2001:db8:2::80',kind:'server'}],events:neighborDiscovery},
}
