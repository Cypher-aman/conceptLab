const segments = [1001, 1101, 1201]
const size = 100

export function deliveryFrames(drop: boolean) {
  const received = new Set<number>()
  const frames = [{ kind: 'ready', sequence: 1001, ack: 1001, message: 'Three segments are ready to send.', buffered: [] as number[] }]
  let next = 1001

  function record(kind: string, sequence: number, message: string) {
    frames.push({ kind, sequence, ack: next, message, buffered: [...received].filter(byte => byte >= next) })
  }

  function transmit(sequence: number, lost = false, retry = false) {
    record(retry ? 'retry' : 'send', sequence, `Sender ${retry ? 'retransmits' : 'sends'} bytes ${sequence}–${sequence + size - 1}.`)
    if (lost) {
      record('lost', sequence, 'The middle segment is dropped. The receiver sees nothing.')
      return
    }
    received.add(sequence)
    const previous = next
    while (received.has(next)) next += size
    const action = next === previous ? 'Out-of-order bytes are buffered.' : 'Contiguous bytes can be delivered.'
    record('ack', sequence, `${action} Receiver sends ACK ${next}.`)
  }

  segments.forEach(sequence => transmit(sequence, drop && sequence === 1101))
  if (drop) {
    record('timeout', 1101, 'The oldest unacknowledged segment times out in this example.')
    transmit(1101, false, true)
  }
  return frames
}
