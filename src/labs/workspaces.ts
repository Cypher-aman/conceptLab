import { usesPacketLab } from './PacketLab'
import { diagnosticModels } from './diagnosticModels'

export const foundationBenches: Record<string, {kind: string; name: string; action: string}> = {
  'network-basics': {kind:'networks', name:'Home network', action:'Send a local print job, then send a request through the router. Trace which links each one needs.'},
  'local-ethernet': {kind:'ethernet', name:'Ethernet explorer', action:'Compare the flooded copies with a frame the switch can forward to a known port.'},
  'wireless-access': {kind:'wifi', name:'Airtime bench', action:'Add a second transmitter and inspect who gets each moment on the channel.'},
  'ip-subnets': {kind:'subnet', name:'Subnet planner', action:'Follow a print job over one shared network and then through a router between two networks.'},
  'join-network': {kind:'join', name:'DHCP explorer', action:'Follow Discover, Offer, Request, and Acknowledge to see when the laptop gets an IPv4 lease.'},
  'link-performance': {kind:'delay', name:'Link timing bench', action:'Change file size, link rate and distance independently to see where transfer time goes.'},
}

export function instrument(slug: string) {
  if (Object.hasOwn(foundationBenches,slug)) return foundationBenches[slug]
  if (slug === 'ip') return {name:'IPv4 forwarding lab',action:'Send to one server along two possible paths. Read the entry router’s table and follow the chosen branch all the way to delivery.'}
  if (slug === 'cloud-networking') return {name:'Load balancer lab',action:'Route the same 18 requests across three private servers. Compare policies, queue wait, and slow or draining targets.'}
  if (slug === 'tcp-close') return {name:'TCP window lab',action:'Change receiver buffer usage and congestion limits. Calculate when TCP can send again.'}
  if (slug === 'forwarding-and-mtu') return {name:'Path MTU lab',action:'Compare small and oversized packets through a tunnel, and see how feedback changes the retry.'}
  if (slug === 'network-boundaries') return {name:'Gateway console',action:'Diagnose a connection timeout using packet captures, a NAT table, and a firewall log.'}
  if (slug === 'tls') return {name:'TLS protocol explorer',action:'Follow one secure connection from TCP setup to encrypted HTTP and shutdown.'}
  if (slug === 'dns') return {name:'Resolver clock',action:'Move time forward and compare a cached answer with a fresh lookup.'}
  if (slug === 'merge-sort') return { name: 'Merge Sort lab', action: 'Step through every split, comparison, and merge. Watch the active JavaScript line and the items still waiting.' }
  if (slug === 'array-memory') return { name: 'Memory bench', action: 'Select an element to trace its index to the exact bytes it occupies.' }
  if (slug === 'network-layers') return { name: 'OSI stack', action: 'Follow one photo through both devices and the router between them.' }
  if (slug === 'http' || slug === 'troubleshooting') return { name: 'Network inspector', action: slug === 'http' ? 'Load the storefront twice and inspect which responses reuse a cached body.' : 'Reload the storefront and inspect the slow request in the waterfall.' }
  if (usesPacketLab(slug)) {
    const action: Record<string,string> = {
      tcp: 'Deliver bytes out of order and inspect what the app can read.',
      udp: 'Send to two ports and see which application receives each datagram.',
      'queues-and-jitter': 'Change the arrival rate and watch the queue grow or drain.',
      'link-performance': 'Change the link rate and watch how many packets leave on each tick.',
    }
    return { name: 'Packet workbench', action: action[slug] }
  }
  const model = diagnosticModels[slug]
  return model ? {name:model.tool, action:model.problem} : { name: 'Guided model', action: 'Inspect each change as you move through the model.' }
}
