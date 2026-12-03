import type { Concept } from '../curriculum'

export const explorerTopics = [
  {slug:'http',name:'HTTP',step:'HTTP request',label:'Inspect an HTTP request'},
  {slug:'dns',name:'DNS',step:'DNS answer',label:'Inspect a DNS answer'},
  {slug:'tcp',name:'TCP',step:'SYN + ACK',label:'Inspect the server’s SYN + ACK'},
  {slug:'tls',name:'TLS',step:'Certificate',label:'Inspect the TLS certificate'},
  {slug:'join-network',name:'DHCP',step:'DHCPACK',label:'Inspect the assigned lease'},
  {slug:'local-ethernet',name:'Ethernet',step:'Flood to port 2',label:'Inspect an unknown unicast'},
  {slug:'local-delivery-lab',name:'ARP',step:'arp-reply',label:'Inspect the printer’s ARP reply'},
  {slug:'ip',name:'IPv4',step:'longest-prefix',label:'Inspect the route decision'},
  {slug:'forwarding-and-mtu',name:'MTU',step:'fragmentation-needed',label:'Inspect the ICMP size feedback'},
  {slug:'network-boundaries',name:'NAT',step:'nat-3',label:'Inspect the translated reply'},
] as const

export type TraceStart = {scenario?:string;message?:string}

export function labLink(lesson:Pick<Concept,'subjectId'|'slug'>, start:TraceStart={}) {
  const params = new URLSearchParams()
  if(start.scenario)params.set('case',start.scenario)
  if(start.message)params.set('message',start.message)
  return '#/playground/'+lesson.subjectId+'/'+lesson.slug+(params.size?'?'+params:'')
}
