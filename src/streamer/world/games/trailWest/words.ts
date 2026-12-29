import { say } from '../../ride/moments'
import type { State } from '../../types'
import type { Run } from './run'

// The storyteller: one line at a time, in capitals, with a full stop, at most 32 letters. It is typed, stays a while and goes.

/** Letters a second; ticks a line stays, and how soon another may push it away. */
export const TYPE = { speed: 40, stays: 132, least: 66 }

export function tell(r: Run, s: State, text: string): void {
  r.said.push(text)
  if (r.said.length > 40) r.said.shift()
  if (!r.line || s.tick - r.line.tick > TYPE.least + (r.line.text.length / TYPE.speed) * 60) {
    r.line = { text, tick: s.tick }
    say(s, 'types', 1, s.ride.at, 1, text)
  } else if (r.next.length < 3) r.next.push(text)
}
/** Once in a run. */
export const once = (r: Run, s: State, text: string): void => { if (!r.said.includes(text)) tell(r, s, text) }

export function lines(r: Run, s: State): void {
  if (!r.line) return
  const age = s.tick - r.line.tick - (r.line.text.length / TYPE.speed) * 60
  if (r.next.length && age > TYPE.least) {
    r.line = { text: r.next.shift()!, tick: s.tick }
    say(s, 'types', 1, s.ride.at, 1, r.line.text)
  } else if (age > TYPE.stays) r.line = null
}

export const COMES = [
  '', '', 'OX NUMBER 2 KNOWS GREG.', 'OX NUMBER 3 KNOWS NUMBER 2.', 'OX NUMBER 4 KNOWS NOBODY.', 'OX NUMBER 5 SAW A QUEUE.', 'OX NUMBER 6 IS A COW.',
  'OX NUMBER 7 IS ASLEEP.', 'OX NUMBER 8 HAS A TICKET.',
]
/** Each time round Greg notices a little more. */
export const ROUNDS = ['', 'GREG DID NOT NOTICE.', 'GREG NOTICED SOMETHING.', 'GREG ASKS IF THAT WAS NEEDED.', 'GREG HAS STOPPED COUNTING.']
/** The eight who ride along when nobody else is there. */
export const NAMES = ['okayholdon', 'TrainGuy', 'bread', 'bread2', 'olga_k', 'soup_dealer', 'BigRob77', 'fish']
export const nameOf = (s: State, who: number): string => (s.names?.[who] ?? NAMES[who % 8]!).toUpperCase().slice(0, 12)
