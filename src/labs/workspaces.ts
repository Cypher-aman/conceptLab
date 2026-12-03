import { usesPacketLab } from './PacketLab'
import { diagnosticModels } from './diagnosticModels'

export const foundationBenches: Record<string, {kind: string; name: string; action: string}> = {
  'network-basics': {kind:'networks', name:'Home network', action:'Send a local print job, then send a request through the router. Trace which links each one needs.'},
  'local-ethernet': {kind:'ethernet', name:'Switch bench', action:'Send a frame and a reply. Watch the switch learn which port leads to each device.'},
  'wireless-access': {kind:'wifi', name:'Airtime bench', action:'Add a second transmitter and inspect who gets each moment on the channel.'},
  'ip-subnets': {kind:'subnet', name:'Subnet planner', action:'Resize the local address range and see whether the printer needs a gateway.'},
  'join-network': {kind:'join', name:'New laptop bench', action:'Join Wi-Fi and follow the messages that give your laptop a usable address.'},
  'link-performance': {kind:'delay', name:'Link timing bench', action:'Change file size, link rate and distance independently to see where transfer time goes.'},
}

export function instrument(slug: string) {
  if (Object.hasOwn(foundationBenches,slug)) return foundationBenches[slug]
  if (slug === 'network-boundaries') return {name:'Gateway console',action:'Diagnose a connection timeout using packet captures, a NAT table, and a firewall log.'}
  if (slug === 'tls') return {name:'TLS connection trace',action:'Follow a secure visit from TCP setup through certificate checks, encrypted HTTP, and shutdown.'}
  if (slug === 'dns') return {name:'Resolver clock',action:'Move time forward and compare a cached answer with a fresh lookup.'}
  if (slug === 'array-memory') return { name: 'Memory bench', action: 'Select an element to trace its index to the exact bytes it occupies.' }
  if (slug === 'network-layers') return { name: 'OSI stack', action: 'Follow one photo through both devices and the router between them.' }
  if (slug === 'http' || slug === 'troubleshooting') return { name: 'Network inspector', action: slug === 'http' ? 'Load the storefront twice and inspect which responses reuse a cached body.' : 'Reload the storefront and inspect the slow request in the waterfall.' }
  if (usesPacketLab(slug)) {
    const action: Record<string,string> = {
      tcp: 'Deliver bytes out of order and inspect what the app can read.',
      udp: 'Send to two ports and see which application receives each datagram.',
      ip: 'Change a destination and follow the router’s next-hop decision.',
      'forwarding-and-mtu': 'Increase the packet size and inspect the router’s forwarding decision.',
      'queues-and-jitter': 'Change the arrival rate and watch the queue grow or drain.',
      'link-performance': 'Change the link rate and watch how many packets leave on each tick.',
    }
    return { name: 'Packet workbench', action: action[slug] }
  }
  const model = diagnosticModels[slug]
  return model ? {name:model.tool, action:model.problem} : { name: 'Guided model', action: 'Inspect each change as you move through the model.' }
}
