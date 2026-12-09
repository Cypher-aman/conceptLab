import type { Concept } from '../curriculum'

export const explorerTopics = [
  {slug:'http',name:'HTTP',step:'HTTP request',label:'Inspect an HTTP request'},
  {slug:'dns',name:'DNS',step:'DNS answer',label:'Inspect a DNS answer'},
  {slug:'tcp',name:'TCP',step:'SYN + ACK',label:'Inspect the server’s SYN + ACK'},
  {slug:'tls',name:'TLS',step:'Certificate',label:'Inspect the TLS certificate'},
  {slug:'join-network',name:'DHCP',step:'DHCPACK',label:'Inspect the assigned lease'},
  {slug:'local-ethernet',name:'Ethernet',step:'Flood to port 2',label:'Inspect an unknown unicast'},
  {slug:'local-delivery-lab',name:'ARP',step:undefined,label:'Follow the printer’s address lookup from the start'},
  {slug:'ip',name:'IPv4',step:'longest-prefix',label:'Inspect the route decision'},
  {slug:'forwarding-and-mtu',name:'MTU',step:'fragmentation-needed',label:'Inspect the ICMP size feedback'},
  {slug:'network-boundaries',name:'NAT',step:'nat-3',label:'Inspect the translated reply'},
  {slug:'wireless-access',name:'Wi-Fi airtime',step:'retry-frame',scenario:'alternate',label:'Inspect a retried Wi-Fi frame'},
  {slug:'wireless-mobility',name:'Wi-Fi roaming',step:'reassociate',label:'Inspect the move to another access point'},
  {slug:'vlans-and-loops',name:'VLANs',step:'tagged-link',label:'Inspect a tagged trunk frame'},
  {slug:'ipv6-neighbor-discovery',name:'IPv6 ND',step:'ra',label:'Inspect the router advertisement'},
  {slug:'ip-subnets',name:'Subnets',step:undefined,label:'Follow the print job from the start'},
  {slug:'route-learning',name:'Route learning',step:'shortest-path',scenario:'alternate',label:'Inspect route convergence after a failure'},
  {slug:'udp',name:'UDP',step:'socket-lookup',label:'Inspect the UDP socket lookup'},
  {slug:'tcp-close',name:'TCP close',step:'half-close-data',scenario:'alternate',label:'Inspect data after the client’s FIN'},
  {slug:'network-basics',name:'Local vs internet',step:'uplink',scenario:'alternate',label:'Inspect the disconnected uplink'},
  {slug:'network-layers',name:'Network layers',step:'next-wrapper',label:'Inspect the replacement frame'},
  {slug:'link-performance',name:'Link delay',step:'last-bit-arrival',label:'Inspect the last bit’s arrival time'},
  {slug:'queues-and-jitter',name:'Queues',step:'service-2',scenario:'alternate',label:'Inspect a full buffer'},
  {slug:'address-planning',name:'Address planning',step:'allocation-check',label:'Inspect overlapping subnet ranges'},
  {slug:'app-patterns',name:'Media playout',step:'playout-decision',label:'Inspect a missed playback deadline'},
  {slug:'cloud-networking',name:'Load balancers',step:undefined,label:'Compare routing across three servers'},
  {slug:'array-memory',name:'Arrays in memory',step:'read-second',label:'Inspect the bytes used by a read'},
  {slug:'troubleshooting',name:'Request timing',step:'timing-conclusion',label:'Inspect where the response took time'},
] as const

export type TraceStart = {scenario?:string;message?:string;array?:string;frame?:string;mode?:string}

export function labLink(lesson:Pick<Concept,'subjectId'|'slug'>, start:TraceStart={}) {
  const params = new URLSearchParams()
  if(start.scenario)params.set('case',start.scenario)
  if(start.message)params.set('message',start.message)
  return '#/playground/'+lesson.subjectId+'/'+lesson.slug+(params.size?'?'+params:'')
}
