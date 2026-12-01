import { useState } from 'react'
import {
  experiments,
  parts,
  receiverAfter,
  type Experiment,
  type Event,
} from './tcpModel'

const scenarios: Record<Experiment, string> = {
  loss: 'Lose the middle segment',
  reorder: 'Deliver the last segment first',
  normal: 'Deliver everything in order',
  duplicate: 'Deliver a duplicate',
}
function eventText(event: Event) {
  const word = parts[event.part]
  if (event.action === 'drop') return `Drop “${word}” on the way`
  if (event.action === 'retry') return `Retransmit “${word}” after timeout`
  return `Deliver “${word}” to the receiver`
}

export default function TcpLab() {
  const [scenario, setScenario] = useState<Experiment>('loss')
  const [step, setStep] = useState(0)
  const [guess, setGuess] = useState<number | null>(null)
  const [previousGuess, setPreviousGuess] = useState<number | null>(null)
  const [inspect, setInspect] = useState(1)
  const events = experiments[scenario]
  const state = receiverAfter(events.slice(0, step))
  const last = events[step - 1]
  const next = events[step]
  const prior = receiverAfter(events.slice(0, Math.max(0, step - 1)))
  let explanation =
    'The application wrote CACTUS. Each letter is one ASCII byte. The receiver expects byte 101 first.'
  if (last) {
    if (last.action === 'drop')
      explanation =
        'Nothing reached the receiver. It generates no ACK for this lost segment. The sender will need other evidence of loss.'
    else if (prior.received.has(last.part))
      explanation =
        'These sequence numbers were already received. The receiver acknowledges its current position and discards the duplicate payload.'
    else if (state.ack === prior.ack)
      explanation = `The receiver buffers “${parts[last.part]}”. It still needs byte ${state.ack}, so the cumulative ACK stays there.`
    else
      explanation = `Bytes 101–${state.ack - 1} are now contiguous. The application can read “${state.readable}” in order. The receiver acknowledges ${state.ack}.`
  }
  function reset(value: Experiment) {
    setScenario(value)
    setStep(0)
    setGuess(null)
    setPreviousGuess(null)
  }
  return (
    <div className="experiment">
      <label className="parameter">
        Delivery scenario
        <select
          value={scenario}
          onChange={(e) => reset(e.target.value as Experiment)}
        >
          {Object.entries(scenarios).map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <div className="instrument">
        <div className="instrument-title">
          <span>Receiver’s byte stream</span>
          <code>TCP / ASCII</code>
        </div>
        <div className="byte-strip">
          {parts.map((part, i) => {
            const status =
              i < state.prefix
                ? 'Readable'
                : state.received.has(i)
                  ? 'Buffered'
                  : 'Missing'
            return (
              <button
                key={part}
                data-status={status}
                aria-pressed={inspect === i}
                onClick={() => setInspect(i)}
              >
                <small>
                  SEQ {101 + i * 2}–{102 + i * 2}
                </small>
                <b>{part}</b>
                <span>{status}</span>
              </button>
            )
          })}
        </div>
        <div className="readouts">
          <div>
            <small>Application can read</small>
            <strong>{state.readable || '∅'}</strong>
          </div>
          <div>
            <small>Next byte expected</small>
            <strong>{state.ack}</strong>
          </div>
        </div>
        <details className="inspector" open>
          <summary>Inspect “{parts[inspect]}”</summary>
          <code>
            SEQ {101 + inspect * 2} · LEN 2 · HEX{' '}
            {parts[inspect]
              .split('')
              .map((c) => c.charCodeAt(0).toString(16).toUpperCase())
              .join(' ')}
          </code>
        </details>
      </div>
      <div className="observation" aria-live="polite">
        <b>{step ? `Observed · event ${step}` : 'Starting state'}</b>
        <p>
          {previousGuess !== null &&
            (previousGuess === state.ack
              ? 'Your prediction matched. '
              : `You predicted ${previousGuess}. `)}
          {explanation}
        </p>
      </div>
      {next && (
        <fieldset>
          <legend>
            {eventText(next)}. Which byte will the receiver expect next?
          </legend>
          <div className="choices">
            {[101, 103, 105, 107].map((number) => (
              <button
                key={number}
                aria-pressed={guess === number}
                onClick={() => setGuess(number)}
              >
                {number}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="controls">
        {next && (
          <button
            className="primary"
            onClick={() => {
              setStep(step + 1)
              setPreviousGuess(guess)
              setGuess(null)
              setInspect(next.part)
            }}
          >
            {guess === null ? 'Observe this event' : 'Test my prediction'} →
          </button>
        )}
        {step > 0 && (
          <button
            onClick={() => {
              setStep(step - 1)
              setGuess(null)
              setPreviousGuess(null)
            }}
          >
            Undo event
          </button>
        )}
        <button onClick={() => reset(scenario)}>Start over</button>
      </div>
      {step > 0 && (
        <details className="event-log">
          <summary>Compare events ({step})</summary>
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Readable</th>
                <th>ACK sent</th>
              </tr>
            </thead>
            <tbody>
              {events.slice(0, step).map((event, index) => {
                const after = receiverAfter(events.slice(0, index + 1))
                return (
                  <tr key={index}>
                    <td>{eventText(event)}</td>
                    <td>{after.readable || '∅'}</td>
                    <td>{event.action === 'drop' ? 'None' : after.ack}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </details>
      )}
      <details>
        <summary>Model assumptions</summary>
        <p>
          A connection is established. ACKs return immediately and the receiver
          buffers out-of-order bytes. Each event includes any resulting ACK. In
          the loss case one duplicate ACK arrives, and a timer triggers
          recovery. Real hosts can delay ACKs, use SACK, and vary segment size.
        </p>
      </details>
    </div>
  )
}
