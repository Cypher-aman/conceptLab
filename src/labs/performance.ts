import { type LabCase, type Step } from './model'

const cases = [
  { title: 'Slow first visit', issue: 'DNS lookup', setting: 'Resolver', options: ['Slow resolver','Healthy resolver'], clue: 'The resolver waits before returning an IP address.' },
  { title: 'Slow API response', issue: 'Waiting for response', setting: 'Java service cache', options: ['Cold cache','Warm cache'], clue: 'The request reached the service. Time to first byte includes time spent waiting for server work.' },
  { title: 'Slow image download', issue: 'Content download', setting: 'Image format', options: ['Full-size PNG','Optimized image'], clue: 'Headers arrive quickly. The browser spends most of the time receiving the image body.' },
] as const

export const performanceLabs: LabCase[] = cases.map((scenario, index) => {
  const causes = ['DNS lookup', 'Waiting for response', 'Content download']
  return {
    title: scenario.title,
    timed: true,
    browser: true,
    task: 'Load the shop, find the phase responsible for most of the delay, then change one setting and reload.',
    setting: scenario.setting,
    initial: 'slow',
    options: scenario.options.map((label, i) => ({label, value: i ? 'fast' : 'slow'})),
    diagnosis: scenario.issue,
    initialEvidence: (index === 0 ? '/index.html' : index === 1 ? '/api/orders' : '/hero.png') + '/' + scenario.issue,
    diagnoses: causes.map(label => ({label, value:label})),
    run(value) {
      const fast = value === 'fast'
      const step = (label: string, ms: number, detail: string): Step => ({
        label, ms, detail,
      })
      const page = [
        step('DNS lookup', index === 0 && !fast ? 800 : 18, index === 0 && !fast ? scenario.clue : 'Resolve shop.example to an IP address.'),
        step('TCP connect', 36, 'Open a TCP connection to the server.'),
        step('TLS handshake', 44, 'Verify the server and establish encryption.'),
        step('Waiting for response', 55, 'Wait for the first byte of the HTML response.'),
        step('Content download', 20, 'Read the HTML document.'),
      ]
      const documentReady = page.reduce((sum, phase) => sum + phase.ms, 0)
      return {
        passed: fast,
        outcome: fast ? 'The slow phase is back within budget.' : 'The page loaded, but one phase took longer than expected.',
        requests: [
          { name: '/index.html', status: '200 OK', steps: page, headers: 'Content-Type: text/html\nConnection: keep-alive', response: '<main>Shop</main>' },
          { name: '/api/orders', status: '200 OK', offset: documentReady, steps: [
            step('Waiting for response', index === 1 && !fast ? 960 : 65, index === 1 && !fast ? scenario.clue : 'Wait for the orders API to respond on an existing connection.'),
            step('Content download', 24, 'Read the JSON body.'),
          ], headers: 'Content-Type: application/json', response: '{"orders":[{"id":42}]}' },
          { name: '/hero.png', status: '200 OK', offset: documentReady, steps: [
            step('Waiting for response', 35, 'Wait for the image headers on an existing connection.'),
            step('Content download', index === 2 && !fast ? 1100 : 95, index === 2 && !fast ? scenario.clue : 'Transfer the image body.'),
          ], headers: 'Content-Type: ' + (index === 2 && fast ? 'image/webp' : 'image/png'), response: 'Image loaded.' },
        ],
      }
    },
  }
})
