export type Policy = 'round-robin' | 'least-outstanding'
export type Incident = 'none' | 'slow' | 'unhealthy' | 'drain' | 'all-down'
const targets = ['A','B','C'] as const
export type Target = typeof targets[number]
export type Decision = {
  id: number; route: string; arrival: number; start: number; finish: number
  target: Target | null; eligible: Target[]; depth: Record<Target,number>; reason: string
}

export function runLoadBalancer(policy: Policy, incident: Incident, interval: number, slowCost: number): Decision[] {
  const decisions: Decision[] = []
  const freeAt = {A:0,B:0,C:0}
  let cursor = 0
  for (let index=0;index<18;index++) {
    const arrival=index*interval
    const id=index+1
    const reports=index%6===0
    const route=reports?'/reports':'/orders'
    const eligible=targets.filter(target=>!(incident==='all-down'&&arrival>=400&&arrival<850)&&!(target==='A'&&
      ((incident==='unhealthy'&&arrival>=400&&arrival<850)||(incident==='drain'&&arrival>=400))))
    const depth={A:0,B:0,C:0}
    decisions.forEach(request=>{
      if(request.target&&request.finish>arrival)depth[request.target]++
    })
    const order=targets.map((_,offset)=>targets[(cursor+offset)%targets.length]).filter(target=>eligible.includes(target))
    const smallest=Math.min(...eligible.map(target=>depth[target]))
    const target=(policy==='least-outstanding'?order.find(node=>depth[node]===smallest):order[0])??null
    if(!target) {
      decisions.push({id,route,arrival,start:arrival,finish:arrival,target,eligible,depth,reason:'No eligible target. The balancer returns HTTP 503 under this lab policy.'})
      continue
    }
    cursor=(targets.indexOf(target)+1)%targets.length
    const start=Math.max(arrival,freeAt[target])
    const work=(reports?slowCost:90)*(incident==='slow'&&target==='A'?3:1)
    const finish=freeAt[target]=start+work
    const minCount=eligible.filter(node=>depth[node]===smallest).length
    const reason=policy==='round-robin'?target+' is the next eligible target in the rotation. Queue depth is ignored.':
      target+' has '+depth[target]+' outstanding. '+(minCount>1?'Several targets tie, so rotation breaks the tie.':'That is the fewest among eligible targets.')
    decisions.push({id,route,arrival,start,finish,target,eligible,depth,reason})
  }
  return decisions
}

export function latencySummary(requests: Decision[]) {
  const latencies=requests.filter(entry=>entry.target).map(entry=>entry.finish-entry.arrival).sort((a,b)=>a-b)
  return {
    p95:latencies[Math.ceil(latencies.length*.95)-1]??0,
    maxWait:Math.max(0,...requests.map(request=>request.start-request.arrival)),
  }
}
