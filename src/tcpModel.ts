export type Experiment = 'loss' | 'reorder' | 'normal' | 'duplicate'
export type Event = { part: number; action: 'arrive' | 'drop' | 'retry' }
export const parts = ['CA', 'CT', 'US']
const arrive = (part: number): Event => ({ part, action: 'arrive' })
export const experiments: Record<Experiment, Event[]> = {
  loss: [
    arrive(0),
    { part: 1, action: 'drop' },
    arrive(2),
    { part: 1, action: 'retry' },
  ],
  reorder: [arrive(2), arrive(0), arrive(1)],
  normal: [arrive(0), arrive(1), arrive(2)],
  duplicate: [arrive(0), arrive(0), arrive(1), arrive(2)],
}
export function receiverAfter(events: Event[]) {
  const received = new Set(
    events
      .filter((event) => event.action !== 'drop')
      .map((event) => event.part),
  )
  let prefix = 0
  while (received.has(prefix)) prefix++
  return {
    received,
    prefix,
    ack: 101 + 2 * prefix,
    readable: parts.slice(0, prefix).join(''),
  }
}
