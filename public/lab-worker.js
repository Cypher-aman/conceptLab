const scope = new URL(self.registration.scope)
const prefix = scope.pathname + '__lab/'
const encoder = new TextEncoder()

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (url.origin === scope.origin && url.pathname.startsWith(prefix)) {
    event.respondWith(serve(url, event.request))
  }
})

const assets = {
  'shop.html': ['text/html', '<main><h1>Field Supply</h1><p>Outdoor equipment and recent orders.</p></main>'],
  'shop.css': ['text/css', '.shop { color: #192b26; background: #f4f5ee; }'],
  'orders.json': ['application/json', JSON.stringify({orders:[{id:1042,item:'Day pack',status:'Shipped'}]},null,2)],
  'hero.svg': ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 170"><path fill="#cadac4" d="M0 0h480v170H0z"/><path fill="#50735c" d="M0 170 155 28l118 115 83-85 124 112Z"/><circle cx="85" cy="51" r="20" fill="#ffd38b"/></svg>'],
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

async function serve(url, request) {
  const asset = url.pathname.slice(prefix.length)
  const resource = assets[asset]
  if (!resource) return new Response('Unknown lab resource', {status:404})
  const problem = url.searchParams.get('problem')
  const fixed = url.searchParams.get('fixed') === '1'
  const profile = url.searchParams.get('profile')
  const slowServer = !fixed && problem === 'server' && asset === 'orders.json'
  const heavyBody = !fixed && problem === 'body' && asset === 'hero.svg'
  const reject = !fixed && problem === 'error' && asset === 'orders.json'
  const currentFixture = url.searchParams.get('fixture') === 'v2'
  const brand = currentFixture ? 'stackunfold' : 'conceptlab'
  const version = `"${brand}-${asset}${heavyBody ? '-raw' : '-compact'}"`
  const mime = reject ? 'application/json' : resource[0]
  const code = reject ? 503 : 200
  const reusable = asset === 'hero.svg' || asset === 'shop.css'
  const wait = (profile === 'slow' ? 150 : 12) + (slowServer ? 780 : 0)
  await delay(wait)
  const fixtureHeader = currentFixture ? 'X-StackUnfold-Fixture' : 'X-ConceptLab-Fixture'
  const headers = {'Content-Type':mime,'ETag':version,[fixtureHeader]:'service-worker'}
  if (reusable && request.headers.get('If-None-Match') === version) {
    return new Response(null,{status:304,headers})
  }

  const text = reject ? JSON.stringify({error:'Orders service temporarily unavailable'}) : resource[1]
  const payload = heavyBody ? text.replace('</svg>', '<desc>' + ' '.repeat(160000) + '</desc></svg>') : text
  const bytes = encoder.encode(payload)
  const chunk = profile === 'slow' || heavyBody ? 10000 : bytes.length
  const interval = heavyBody ? 55 : profile === 'slow' ? 30 : 0
  let cursor = 0
  const stream = new ReadableStream({
    async pull(controller) {
      if (cursor && interval) await delay(interval)
      controller.enqueue(bytes.slice(cursor, cursor + chunk))
      cursor += chunk
      if (cursor >= bytes.length) controller.close()
    },
  })
  return new Response(stream,{status:code,headers})
}
