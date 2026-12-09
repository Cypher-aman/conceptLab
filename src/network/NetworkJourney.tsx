import { useState, type ReactNode } from 'react'
import { SwitchTrace } from './Foundations'
import { JoinStory, Room } from './Room'
import '../stories/stories.css'
import './foundations.css'
import './journey.css'

type Scene = {
  title: string
  setup: string
  action: string
  result: string
  picture: (acted: boolean) => ReactNode
}

function Airtime({ slots }: { slots: string[] }) {
  return (
    <figure className="journey-figure">
      <figcaption>Four moments on the same Wi-Fi channel</figcaption>
      <ol className="airtime">
        {slots.map((slot, i) => (
          <li key={i} className={slot === 'Busy' || slot === 'Lost' ? 'airtime-other' : ''} style={{ animationDelay: i * 130 + 'ms' }}>
            <small>{i + 1}</small>{slot}
          </li>
        ))}
      </ol>
    </figure>
  )
}

function LinkTiming({ rate, distance }: { rate: number; distance: number }) {
  const send = 80 / rate
  const travel = distance / 200
  return (
    <figure className="journey-figure">
      <figcaption>When the last bit reaches the other end</figcaption>
      <div className="timing-track" aria-hidden="true">
        <span className="timing-send" style={{ width: send / 18 * 100 + '%' }} />
        <span className="timing-travel" style={{ width: travel / 18 * 100 + '%' }} />
      </div>
      <dl className="timing-key">
        <div><dt>Put bits onto the link</dt><dd>{send} ms</dd></div>
        <div><dt>Last bit travels</dt><dd>{travel} ms</dd></div>
        <div><dt>Total</dt><dd>{Number((send + travel).toFixed(2))} ms</dd></div>
      </dl>
    </figure>
  )
}

function AddressRange({ narrow }: { narrow: boolean }) {
  return (
    <figure className="journey-figure">
      <figcaption>Local address range · 192.168.1.0–{narrow ? '127' : '255'}</figcaption>
      <div className="address-track" aria-hidden="true">
        <span className="address-local" style={{ width: narrow ? '50%' : '100%' }} />
        <span className="address-pin" style={{ left: '7.8%' }} />
        <span className="address-pin" style={{ left: '54.7%' }} />
      </div>
      <dl className="timing-key">
        <div><dt>Laptop</dt><dd>.20</dd></div>
        <div><dt>Printer</dt><dd>.140 · {narrow ? 'outside' : 'inside'}</dd></div>
      </dl>
    </figure>
  )
}

function SwitchPicture({ phase }: { phase: number }) {
  return (
    <figure className="journey-figure">
      <SwitchTrace phase={phase} />
      <figcaption>
        {phase < 0 ? 'The switch has an empty address table.' : phase === 0 ? 'A is on port 1. B is still unknown.' : 'A is on port 1. B is on port 2.'}
      </figcaption>
    </figure>
  )
}

const journeys = {
  'network-basics': [
    {
      title: 'Print at home',
      setup: 'Your laptop and printer both connect to the same home box. Where will a print job go?',
      action: 'Send the print job',
      result: 'The home box forwards the job to the printer. It stays on the local network.',
      picture: (on) => <Room offline={false} path={on ? ['laptop', 'box', 'printer'] : ['laptop']} caption={on ? 'Laptop → home router → printer' : 'The print job is ready on the laptop.'} />,
    },
    {
      title: 'Open a website',
      setup: 'The website lives on a different network. Your laptop can reach its home router directly.',
      action: 'Request the page',
      result: 'The router forwards the request toward the internet. A router connects different networks.',
      picture: (on) => <Room offline={false} path={on ? ['laptop', 'box', 'web'] : ['laptop']} caption={on ? 'Laptop → home router → internet' : 'The browser is ready to make a request.'} />,
    },
    {
      title: 'Disconnect the internet cable',
      setup: 'Keep the printer and laptop connected to the home box. Try printing with the internet cable unplugged.',
      action: 'Unplug and print again',
      result: 'Printing still works because its local path is intact. A request to a remote website would stop at the router.',
      picture: (on) => <Room offline={on} path={on ? ['laptop', 'box', 'printer'] : ['laptop', 'box', 'web']} caption={on ? 'Print job delivered over the local network.' : 'The router still has its internet connection.'} />,
    },
  ],
  'local-ethernet': [
    {
      title: 'The switch sees A for the first time',
      setup: 'Three computers plug into a switch. A sends to B. The switch starts with an empty address table.',
      action: 'Send A’s first frame',
      result: 'The switch learns A’s address from the frame’s source. It has no entry for B yet, so it copies the frame to the other ports on this local network. Only B accepts it.',
      picture: (on) => <SwitchPicture phase={on ? 0 : -1} />,
    },
    {
      title: 'B replies to A',
      setup: 'The switch now knows which cable reaches A. Watch what it learns when B sends a reply.',
      action: 'Send B’s reply',
      result: 'The reply teaches the switch B’s port. Since it already knows A’s port, the copy goes only to A.',
      picture: (on) => <SwitchPicture phase={on ? 1 : 0} />,
    },
    {
      title: 'A tries the same destination again',
      setup: 'This time the switch knows both ports. Watch the path to B.',
      action: 'Send to B again',
      result: 'Only B’s port gets the frame. The destination address stayed the same. What changed was the switch’s memory.',
      picture: (on) => <SwitchPicture phase={on ? 2 : 1} />,
    },
  ],
  'wireless-access': [
    {
      title: 'One laptop uses the channel',
      setup: 'A Wi-Fi channel provides shared airtime. Start with a laptop that has four pieces of data ready.',
      action: 'Send four pieces',
      result: 'With the channel free for these four moments, the laptop sends four distinct pieces.',
      picture: (on) => <Airtime slots={Array(4).fill(on ? 'Laptop sends' : 'Free')} />,
    },
    {
      title: 'A neighbor starts talking',
      setup: 'The neighbor uses the same channel. What happens to the laptop’s chance to transmit?',
      action: 'Add the neighbor',
      result: 'In this example the laptop waits through two busy moments and sends twice. Actual Wi-Fi devices listen and wait for varying lengths of time before trying.',
      picture: (on) => <Airtime slots={on ? ['Laptop sends', 'Busy', 'Busy', 'Laptop sends'] : Array(4).fill('Laptop sends')} />,
    },
    {
      title: 'One transmission goes missing',
      setup: 'The receiver normally acknowledges a successful delivery. Introduce interference during the first transmission.',
      action: 'Add interference',
      result: 'The laptop retries when it misses the acknowledgment. The retry takes airtime that could have carried a new piece.',
      picture: (on) => <Airtime slots={on ? ['Lost', 'Laptop retries', 'Busy', 'Laptop sends'] : ['Laptop sends', 'Busy', 'Busy', 'Laptop sends']} />,
    },
  ],
  'link-performance': [
    {
      title: 'Send one file along one link',
      setup: 'A 10 kB file holds 80,000 bits. Even after the final bit enters the link, it still has to travel 200 km.',
      action: 'Send at 10 Mb/s',
      result: 'Putting the file’s bits onto the link takes 8 ms. The last bit takes another 1 ms to arrive at the far end.',
      picture: (on) => on ? <LinkTiming rate={10} distance={200} /> : <p className="journey-figure">10 kB ready to send · 200 km to the receiver</p>,
    },
    {
      title: 'Send the same file faster',
      setup: 'Keep the file and distance fixed. Increase the link from 10 to 100 Mb/s.',
      action: 'Increase the link rate',
      result: 'The sender now puts all the bits onto the link in 0.8 ms. The last bit still travels for 1 ms.',
      picture: (on) => <LinkTiming rate={on ? 100 : 10} distance={200} />,
    },
    {
      title: 'Move the receiver farther away',
      setup: 'Keep the faster link, and move the receiver from 200 km to 2,000 km.',
      action: 'Increase the distance',
      result: 'Putting the bits onto the link still takes 0.8 ms. The longer route makes the last bit travel for 10 ms. This example isolates the link and assumes 200,000 km/s.',
      picture: (on) => <LinkTiming rate={100} distance={on ? 2000 : 200} />,
    },
  ],
  'ip-subnets': [
    {
      title: 'Can the laptop send directly?',
      setup: 'The laptop is 192.168.1.20. The printer is 192.168.1.140. The laptop’s /24 prefix defines its local address range.',
      action: 'Check the printer address',
      result: 'Both addresses fall in the /24 range. The laptop looks up the printer’s local hardware address and sends to it directly.',
      picture: (on) => on ? <AddressRange narrow={false} /> : <p className="journey-figure">Laptop .20 · Printer .140</p>,
    },
    {
      title: 'Change the size of the local range',
      setup: 'Keep both device addresses the same, and change the laptop’s prefix to /25.',
      action: 'Apply the /25 prefix',
      result: 'The laptop’s local range ends at .127. The printer is outside it, so the laptop now delivers the packet to the gateway for forwarding. The printer stays the final IP destination.',
      picture: (on) => <AddressRange narrow={on} />,
    },
  ],
} satisfies Record<string, Scene[]>

export function hasNetworkJourney(slug: string) {
  return Object.hasOwn(journeys, slug) || slug === 'join-network' || slug === 'local-delivery-lab'
}

function Walkthrough({ scenes, onShareResult }: { scenes: Scene[]; onShareResult?: (result: { action: string; result: string }) => void }) {
  const [index, setIndex] = useState(0)
  const [acted, setActed] = useState(false)
  const scene = scenes[index]
  const last = index === scenes.length - 1

  function goTo(step: number) {
    setIndex(step)
    setActed(false)
  }

  return (
    <section className="visual-lesson network-journey" aria-label="Interactive walkthrough">
      <div className="micro-copy">
        <small>Walkthrough · {index + 1} of {scenes.length}</small>
        <h2>{scene.title}</h2>
      </div>
      <div className="visual-stage" key={index + '-' + acted}>
        {scene.picture(acted)}
      </div>
      <div className="micro-caption" role="status">
        <strong>{acted ? 'What changed' : 'Before you act'}</strong>
        <p>{acted ? scene.result : scene.setup}</p>
      </div>
      <div className="micro-actions">
        <button className="primary" onClick={() => acted ? goTo(last ? 0 : index + 1) : setActed(true)}>
          {acted ? last ? 'Start again' : 'Next step' : scene.action}
        </button>
        {index > 0 && <button onClick={() => goTo(index - 1)}>Previous step</button>}
        {acted && onShareResult && <button onClick={() => onShareResult({ action: scene.action, result: scene.result })}>Explore this result →</button>}
      </div>
    </section>
  )
}

const printTasks = [
  {
    prompt: 'The laptop can see Home Wi-Fi. What gets it onto the local link?',
    actions: ['Join Home Wi-Fi', 'Send the job to the internet'],
    correct: 0,
    result: 'The laptop can now exchange Wi-Fi messages with the access point.',
    hint: 'The laptop needs a local link before it can send anything.',
  },
  {
    prompt: 'The Wi-Fi link is up. How does the laptop get its own IP address?',
    actions: ['Ask the printer for its address', 'Request network settings'],
    correct: 1,
    result: 'DHCP supplies the laptop with an address and a local range. The printer’s IP falls in that same range.',
    hint: 'The printer can identify itself. The laptop needs a service that assigns addresses.',
  },
  {
    prompt: 'The laptop knows the printer’s IP. Which hardware address belongs on this local delivery?',
    actions: ['Find the printer’s hardware address', 'Find the router’s hardware address'],
    correct: 0,
    result: 'The printer answers the ARP request with its hardware address. The laptop can use it for local delivery.',
    hint: 'The printer is in the local range, so the laptop can address it directly.',
  },
  {
    prompt: 'The internet cable is unplugged. Which path can still deliver the job?',
    actions: ['Send through the internet', 'Send through the home box to the printer'],
    correct: 1,
    result: 'The home box bridges Wi-Fi and the wired printer. The job reaches the printer without crossing the internet link.',
    hint: 'Check whether either device has to leave the local network.',
  },
] as const

function PrintChallenge() {
  const [step, setStep] = useState(0)
  const [solved, setSolved] = useState(false)
  const [miss, setMiss] = useState(false)
  const task = printTasks[step]
  const progress = step + Number(solved)
  const paths = [
    ['laptop'],
    ['laptop', 'box'],
    ['box', 'laptop'],
    ['printer', 'box', 'laptop'],
    ['laptop', 'box', 'printer'],
  ] as const
  const captions = [
    'The job is waiting on the laptop.',
    'The Wi-Fi link is ready.',
    'The laptop has network settings.',
    'The laptop has the printer’s hardware address.',
    'The print job reached the printer.',
  ]

  function advance() {
    setStep((step + 1) % printTasks.length)
    setSolved(false)
    setMiss(false)
  }

  return (
    <section className="visual-lesson network-journey" aria-label="Local delivery challenge">
      <div className="micro-copy">
        <small>Print challenge · {step + 1} of {printTasks.length}</small>
        <h2>{task.prompt}</h2>
      </div>
      <div className="visual-stage">
        <Room path={[...paths[progress]]} caption={captions[progress]} />
      </div>
      <div className="micro-caption" role="status">
        {solved ? task.result : miss ? task.hint : 'Choose what the laptop should do next.'}
      </div>
      <div className="micro-actions">
        {solved ? (
          <button className="primary" onClick={advance}>{progress === printTasks.length ? 'Try again' : 'Next decision'}</button>
        ) : task.actions.map((action, i) => (
          <button key={action} onClick={() => {
            setMiss(i !== task.correct)
            setSolved(i === task.correct)
          }}>{action}</button>
        ))}
      </div>
    </section>
  )
}

export default function NetworkJourney({ slug, onShareResult }: { slug: string; onShareResult?: (result: { action: string; result: string }) => void }) {
  if (slug === 'join-network') return <JoinStory guided />
  if (slug === 'local-delivery-lab') return <PrintChallenge />

  const scenes = journeys[slug as keyof typeof journeys]
  return scenes ? <Walkthrough scenes={scenes} onShareResult={onShareResult} /> : null
}
