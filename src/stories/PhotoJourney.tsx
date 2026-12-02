import { useState } from 'react'
import { findConcept, lessonLink } from '../curriculum'

const jobs = ['Application', 'Presentation', 'Session', 'Transport', 'Network', 'Data link', 'Physical']
const questions = [
  'What should the other app do?',
  'How should it read the picture?',
  'Which exchange are we continuing?',
  'How do the pieces stay in order?',
  'Which computer is the final destination?',
  'Who takes the next local handoff?',
  'What physically crosses the gap?',
]
const txt=(x: number, y: number, s: string, size = 14)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-size="'+size+'">'+s+'</text>';
const mountain='<rect width="120" height="80" fill="#b3dcd1"/><circle cx="92" cy="19" r="10" fill="#ffba66"/><path d="M0 69 40 22 78 67 97 44 120 61V80H0" fill="#518776"/><path d="m28 36 12-14 12 15-10-4-6 5z" fill="#fffbed"/><path d="M0 71 22 59 44 66 74 47 120 70V80H0" fill="#234e48"/>';
const photo=(x: number, y: number, w = 100)=>'<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+w*2/3+'" viewBox="0 0 120 80">'+mountain+'</svg>';
const card=(x: number, y: number, w: number, h: number, inside: string, color = '#fffbed')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="7" fill="'+color+'" stroke="#457062" stroke-width="2"/>'+inside;
const arrow='<path d="M198 85h82m-12-9 12 9-12 9" stroke="#6c8979" stroke-width="3" fill="none"/>';
const tile=(x: number, y: number, s: string, color = '#ffce87',w=48)=>card(x,y,w,37,txt(x+w/2,y+24,s,15),color);
const bits=(x: number, y: number) =>Array.from({length:12},(_,k)=>'<rect x="'+(x+k%4*15)+'" y="'+(y+Math.floor(k/4)*13)+'" width="13" height="11" fill="'+(['#2b6457','#93c2ad','#ffbb73','#5b8975'][k%3+(k%4===0?1:0)])+'"/>').join('');
const actions=['Send the photo','Encode the picture','Continue the exchange','Mark the byte positions','Add the final address','Wrap for this hop','Transmit the bits'];
const scenes = [
(acted: boolean) => card(58,32,100,94,photo(67,42,82)+txt(108,115,'Your gallery',12))+arrow+card(305,32,122,94,acted?photo(321,44,90)+txt(366,119,'Photo request',12):txt(366,85,'Chat app')),
(acted: boolean) => photo(57,47,108)+arrow+card(310,36,110,88,acted?bits(336,47)+txt(365,109,'Picture bytes',13):txt(365,87,'Encoder')),
(acted: boolean) => card(39,42,146,83,txt(112,72,'Photo exchange')+txt(112,101,'Dialogue A',17))+arrow+card(301,42,135,83,txt(369,72,'Next message')+txt(369,101,acted?'Dialogue A':'Which dialogue?',15),acted?'#cee5c8':'#fffbed'),
(acted: boolean) => photo(55,47,100)+arrow+(acted?[0,1,2].map((k)=>tile(288+k*51,65,['1–4','5–8','9–12'][k])).join(''):card(309,51,105,65,txt(361,89,'12 bytes'))),
(acted: boolean) => photo(55,47,100)+arrow+card(296,43,142,79,txt(367,70,'IP packet')+txt(367,99,acted?'To Maya’s device':'To …',17),'#ffdea9'),
(acted: boolean) => card(38,49,139,68,txt(107,79,'Final destination')+txt(107,101,'Maya',17),'#ffdea9')+arrow+card(291,30,151,113,txt(367,56,acted?'Next: home router':'Local frame')+(acted?card(306,69,121,49,txt(366,99,'Final: Maya'),'#ffdea9'):txt(367,99,'Waiting')),'#bfdcc9'),
(acted: boolean) => txt(102,95,'1   0   1   1',21)+arrow+(acted?'<path d="M298 101h8V64h22v37h23V64h45v37h22" fill="none" stroke="#246a59" stroke-width="5"/>':txt(365,93,'Quiet cable'))];
const after = ['The app has a job for its peer: show Maya this photo. A network can carry the request because the app first gave it meaning.','The picture is now a sequence of bytes, small groups of bits. The same sequence can recreate the picture when both ends agree on its format.','A follow-up belongs to dialogue A. Session management lets the endpoints continue the right exchange. The letter is a teaching label.','Each piece has a place. If bytes 5–8 arrive late, the receiver still knows exactly where they belong.','Maya’s device is the endpoint. Routers along the way read its numerical IP address. Here we show its owner’s name for readability.','Look inside the green frame. Maya stays the final destination while the outer label names the neighbor that will take this hop.','A changing signal carries bits across one link. This drawing uses an idealized high/low wire signal. At the far end, the jobs work upward until Maya can view the photo.'];

const relatedLessons = ['cn.tcp', 'cn.ip', 'cn.local-ethernet'].map(findConcept)

const before = [
  'You picked a photo. Tell the chat app what Maya should receive.',
  'Both devices need a shared way to represent the picture.',
  'The two devices already have a dialogue open. Continue that exchange.',
  'Give each piece a position so the receiver can put the picture back together.',
  'The photo has to travel beyond your home network. Give it a final destination.',
  'Your laptop can reach its router directly. Prepare the first local delivery.',
  'The local frame is ready. Turn its bits into a signal the next device can measure.',
]

export default function PhotoJourney() {
  const [step, setStep] = useState(0)
  const [acted, setActed] = useState(false)
  const [complete, setComplete] = useState(false)

  function goTo(index: number) {
    setStep(index)
    setActed(false)
    setComplete(false)
  }

  function next() {
    if (!acted) setActed(true)
    else if (step < jobs.length - 1) goTo(step + 1)
    else setComplete(true)
  }

  const relatedLesson = relatedLessons[step - 3]
  const [input, output] = scenes[step](acted).split(arrow)

  return (
    <section className="visual-lesson photo-journey" aria-label="Photo Journey">
      <div className="micro-copy">
        <small>Photo Journey · {complete ? 'Delivered' : `${step + 1} of ${jobs.length}`}</small>
        <h2>{complete ? 'Maya sees the photo' : questions[step]}</h2>
      </div>
      <div className="visual-stage">
        <svg className="story-picture photo-art" viewBox="30 14 420 142" role="img"
          aria-label={complete ? 'The original photo appears in Maya’s gallery' : questions[step]}>
          {complete ? (
            <g className="photo-change" dangerouslySetInnerHTML={{ __html: photo(166, 22, 148) }} />
          ) : (
            <>
              <g dangerouslySetInnerHTML={{ __html: input + arrow }} />
              <g key={`${step}-${acted}`} className={acted ? 'photo-change' : undefined}
                dangerouslySetInnerHTML={{ __html: output }} />
            </>
          )}
        </svg>
      </div>
      <div className="micro-caption" aria-live="polite">
        <strong>{complete ? 'Receiver' : `Layer ${7 - step} · ${jobs[step]}`}</strong>
        <p>{complete
          ? 'At each hop, the receiving interface recovers bits and opens the local frame. At the destination, the remaining work goes back up the stack until the chat app can display the photo.'
          : acted ? after[step] : before[step]}</p>
      </div>
      <div className="micro-actions">
        <button className="primary" onClick={complete ? () => goTo(0) : next}>
          {complete ? 'Start again' : !acted ? actions[step] : step === 6 ? 'See Maya’s screen' : `Continue to ${jobs[step + 1]}`}
        </button>
        {step > 0 && !complete && <button onClick={() => goTo(step - 1)}>Previous job</button>}
      </div>
      <details className="micro-index">
        <summary>See all seven jobs</summary>
        {relatedLesson && acted && !complete && (
          <p className="journey-note">See this job in practice in <a className="atlas-link" href={lessonLink(relatedLesson)}>{relatedLesson.title}</a>.</p>
        )}
        <nav aria-label="OSI layers">
          {jobs.map((job, i) => <button key={job} aria-current={!complete && i === step ? 'step' : undefined}
            onClick={() => goTo(i)}>{7 - i}. {job}</button>)}
        </nav>
        <p className="journey-note">OSI describes responsibilities. Real internet apps often handle several of the upper-layer jobs together.</p>
      </details>
    </section>
  )
}
