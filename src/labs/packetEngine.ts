export type Datagram = { id: number; port: number; bytes: number; ttl: number }

export type LinkState = {
  sent: number
  queue: Datagram[]
  received: Datagram[]
  dropped: number
  clock: number
  events: string[]
}
export const emptyLink = (): LinkState => ({sent:0,queue:[],received:[],dropped:0,clock:0,events:[]})

export function tickLink(state: LinkState, arrivals: number, capacity: number, buffer: number): LinkState {
  const incoming = Array.from({length:arrivals},(_,i)=>({id:state.sent+i+1,port:4000,bytes:200,ttl:4}))
  const waiting = [...state.queue,...incoming]
  const delivered = waiting.slice(0,capacity)
  const queue = waiting.slice(capacity,capacity+buffer)
  const lost = waiting.slice(capacity+buffer)
  return {
    sent:state.sent+incoming.length,queue,received:[...state.received,...delivered],
    dropped:state.dropped+lost.length,clock:state.clock+1,
    events:[...state.events,`Tick ${state.clock+1} · offered ${incoming.length}, delivered ${delivered.length}, waiting ${queue.length}, dropped ${lost.length}`].slice(-16),
  }
}

export function receiveDatagram(packet: Datagram, sockets: readonly number[]) {
  return sockets.includes(packet.port) ? packet.port : null
}

export function tcpReceive(buffer: readonly number[], start: number, bytes: number) {
  return [...new Set([...buffer,...Array.from({length:bytes},(_,i)=>start+i)])].sort((a,b)=>a-b)
}

export function tcpNextAck(buffer: readonly number[]) {
  let next=1
  for(const position of buffer) {
    if(position!==next)break
    next++
  }
  return next
}

const ipNumber = (ip: string) => ip.split('.').reduce((number,octet)=>number*256+Number(octet),0)
export const routes = [
  {network:'0.0.0.0',mask:0,next:'Gateway',mtu:1500},
  {network:'10.12.0.0',mask:16,next:'Office router',mtu:1500},
  {network:'10.12.4.0',mask:24,next:'Lab router',mtu:1280},
]

export function matchingRoutes(destination:string, labRoute:boolean) {
  return routes.filter(route=>{
    const block=2**(32-route.mask)
    return (labRoute||route.mask!==24)&&Math.floor(ipNumber(destination)/block)===Math.floor(ipNumber(route.network)/block)
  }).sort((a,b)=>b.mask-a.mask)
}

export function forwardPacket(destination: string, ttl: number, bytes: number, labRoute: boolean) {
  const [route]=matchingRoutes(destination,labRoute)
  if(ttl<=1)return {route:null,result:'Dropped · ICMP Time Exceeded'}
  if(bytes>route.mtu)return {route,result:'Dropped · IPv4 ICMP Fragmentation Needed (DF set)'}
  return {route,result:'Forwarded with TTL '+(ttl-1)}
}
