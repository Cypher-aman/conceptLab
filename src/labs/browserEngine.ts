export type Problem = 'server' | 'body' | 'error' | 'cache'
export type Profile = 'default' | 'slow' | 'offline'
export type ResourceType = 'Document' | 'Stylesheet' | 'Fetch' | 'Image'
export type Entry = {
  id: string
  url: string
  name: string
  type: ResourceType
  initiator: string
  started: number
  ended: number | null
  headersAt: number | null
  timestamp: string
  status: number | null
  bytes: number
  requestHeaders: [string, string][]
  responseHeaders: [string, string][]
  body: string
  error?: string
}
export type EngineOptions = {
  problem: Problem
  fixed: boolean
  profile: Profile
  bypassCache: boolean
  blocking: string
}
export type Resource = { name: string; type: ResourceType; initiator: string }
export const documentResource: Resource = {name:'shop.html', type:'Document', initiator:'Navigation'}
export const subresources: Resource[] = [
  {name:'shop.css', type:'Stylesheet', initiator:'shop.html'},
  {name:'orders.json', type:'Fetch', initiator:'shop.html'},
  {name:'hero.svg', type:'Image', initiator:'shop.html'},
]

let setup: Promise<URL> | undefined
export function prepareLab() {
  if (!setup) setup = (async () => {
    if (!('serviceWorker' in navigator)) throw new Error('This lab requires service workers and a secure site.')
    // BASE_URL is relative on GitHub Pages. Resolve from the document, not the hash route.
    const root = new URL(import.meta.env.BASE_URL, document.baseURI)
    const worker = new URL('lab-worker.js',root)
    const registration = await navigator.serviceWorker.register(worker)
    const active = registration.installing ?? registration.waiting ?? registration.active
    if (!active) throw new Error('No lab worker was installed.')
    if (active.state !== 'activated') {
      await new Promise<void>((resolve,reject) => {
        const timeout = window.setTimeout(() => reject(new Error('The lab worker did not start. Retry the request.')),8000)
        const onState = () => {
          if (active.state === 'activated' || active.state === 'redundant') {
            window.clearTimeout(timeout)
            active.removeEventListener('statechange',onState)
            if (active.state === 'activated') resolve()
            else reject(new Error('The lab worker was replaced. Retry the request.'))
          }
        }
        active.addEventListener('statechange', onState)
        onState()
      })
    }
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve,reject) => {
        const timeout = window.setTimeout(() => {
          navigator.serviceWorker.removeEventListener('controllerchange',onController)
          reject(new Error('The page is still waiting for the lab worker. Reload and try again.'))
        },4000)
        const onController = () => {
          if (!navigator.serviceWorker.controller) return
          window.clearTimeout(timeout)
          navigator.serviceWorker.removeEventListener('controllerchange',onController)
          resolve()
        }
        navigator.serviceWorker.addEventListener('controllerchange',onController)
        onController()
      })
    }
    return new URL('__lab/', root)
  })().catch(error => { setup=undefined; throw error })
  return setup
}

export function makeBrowserEngine() {
  const cache = new Map<string,{ tag: string; body: string }>()
  return async function request(root: URL, resource: Resource, options: EngineOptions, signal: AbortSignal, report: (entry: Entry) => void) {
    const url = new URL(resource.name,root)
    url.search = new URLSearchParams({
      problem:options.problem,fixed:options.fixed?'1':'0',profile:options.profile,
      fixture:'v2',
    }).toString()
    const cached = options.bypassCache ? undefined : cache.get(resource.name)
    const initial: Entry = {
      id:crypto.randomUUID(),name:resource.name,url:url.href,type:resource.type,initiator:resource.initiator,
      started:performance.now(),ended:null,headersAt:null,timestamp:new Date().toISOString(),
      status:null,bytes:0,requestHeaders:cached?[['If-None-Match',cached.tag]]:[],
      responseHeaders:[],body:'',
    }
    let state = initial
    report(state)
    function update(fields: Partial<Entry>) {
      state = {...state,...fields}
      report(state)
    }
    try {
      if (options.profile === 'offline') throw new Error('Offline profile')
      const block = options.blocking.trim()
      if (block && resource.name.toLowerCase().includes(block.toLowerCase())) throw new Error('Blocked by lab rule')
      const response = await fetch(url,{signal,cache:'no-store',credentials:'omit',headers:initial.requestHeaders})
      const header = 'x-stackunfold-fixture'
      const legacyHeader = 'x-conceptlab-fixture'
      if (!response.headers.has(header) && !response.headers.has(legacyHeader)) {
        throw new Error('The lab endpoint was not activated. Reload the lesson and retry.')
      }
      const responseHeaders = Array.from(response.headers.entries(), ([name, value]): [string, string] => [
        name === legacyHeader ? header : name,
        value,
      ])
      update({headersAt:performance.now(),status:response.status,responseHeaders})
      if (response.status === 304) {
        update({body:cached?.body ?? '',ended:performance.now()})
        return state
      }
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let text = ''
      let bytes = 0
      if (reader) {
        for (;;) {
          const chunk = await reader.read()
          if (chunk.done) break
          bytes+=chunk.value.byteLength
          text+=decoder.decode(chunk.value,{stream:true})
          update({bytes})
        }
        text+=decoder.decode()
      }
      const tag = response.headers.get('ETag')
      if (response.ok && tag && ['Image','Stylesheet'].includes(resource.type)) cache.set(resource.name,{tag,body:text})
      update({body:text,ended:performance.now()})
      return state
    } catch(error) {
      update({error: signal.aborted ? 'Cancelled' : error instanceof Error ? error.message : 'Request failed',ended:performance.now()})
      return state
    }
  }
}

export function exportHar(entries: Entry[]) {
  const headers = (items: Entry['requestHeaders']) => items.map(([name,value])=>({name,value}))
  return {log:{version:'1.2',creator:{name:'StackUnfold Network Lab',version:'1'},entries:entries.filter(e=>e.ended!==null).map(e=>{
    const time = e.ended! - e.started
    const wait = (e.headersAt ?? e.ended!) - e.started
    return {
      startedDateTime:e.timestamp,time,
      request:{method:'GET',url:e.url,httpVersion:'',cookies:[],headers:headers(e.requestHeaders),queryString:Array.from(new URL(e.url).searchParams,([name,value])=>({name,value})),headersSize:-1,bodySize:0},
      response:{status:e.status??0,statusText:e.error??'',httpVersion:'',cookies:[],headers:headers(e.responseHeaders),content:{size:e.bytes,mimeType:e.responseHeaders.find(([key])=>key==='content-type')?.[1]??'',text:e.status===304?'':e.body},redirectURL:'',headersSize:-1,bodySize:e.bytes},
      cache:{},timings:{send:0,wait,receive:time-wait},_scenarioFixture:true,
    }
  })}}
}
