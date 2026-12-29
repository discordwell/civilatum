import { say } from '../../ride/moments'
import type { State } from '../../types'
import type { Run } from './run'

// The storyteller: one line at a time, in capitals, with a full stop, at most 32 letters. It is typed, stays a while and goes.

/** These two ask for a key, and stay until somebody has pressed it. */
export const START = 'PRESS W FOR WEST.'
export const CALL = 'PRESS E. THEY ARE WAITING.'
/** Letters a second; ticks a line stays, and how soon another may push it away. */
export const TYPE = { speed: 40, stays: 132, least: 66 }

export function tell(r: Run, s: State, text: string): void {
  r.said.push(text)
  if (r.said.length > 40) r.said.shift()
  if (!r.line || s.tick - r.line.tick > TYPE.least + (r.line.text.length / TYPE.speed) * 60) {
    r.line = { text, tick: s.tick }
  } else if (r.next.length < 3) r.next.push(text)
}
/** Once in a run. */
export const once = (r: Run, s: State, text: string): void => { if (!r.said.includes(text)) tell(r, s, text) }

export function lines(r: Run, s: State): void {
  if (!r.line) {
    if (!r.off && s.tick > 60) tell(r, s, START)
    return
  }
  if (r.line.text === START && r.off) r.line = null
  if (!r.line) return
  const age = s.tick - r.line.tick - (r.line.text.length / TYPE.speed) * 60
  if (age < 0 && s.tick % 4 === 0) say(s, 'type', 1, s.ride.at)
  if (r.next.length && age > TYPE.least) {
    r.line = { text: r.next.shift()!, tick: s.tick }
  } else if (age > TYPE.stays && r.line.text !== START && !(r.line.text === CALL && r.now === 'sits')) r.line = null
}

/** What there is to say about an ox who gets on: by who he is, with the number he has up there. */
const COMES: readonly (readonly string[])[] = [
  ['', '', 'KNOWS GREG.', 'KNOWS NUMBER @.', 'KNOWS NOBODY.', 'SAW A QUEUE.', 'IS A COW.', 'IS ASLEEP.',
    'HAS A TICKET.', 'IS BLUE.', 'IS NOT FROM HERE.', 'IS NOT RIPE.', 'CANNOT LOOK.'],
  ['', '', 'IS BACK.', 'BROUGHT A FRIEND.', 'IS THE FRIEND.', 'MISSED THE BUS.', 'IS STILL A COW.',
    'IS STILL ASLEEP.', 'HAS A SEASON TICKET.', 'IS STILL BLUE.', 'HAS SEEN THE SEA.', 'IS ALMOST RIPE.', 'STILL CANNOT LOOK.'],
  ['', '', 'LIKES IT HERE.', 'HAS NOTHING ON TODAY.', 'IS ALSO CALLED GREG.', 'BROUGHT SANDWICHES.', 'DENIES BEING A COW.',
    'DREAMS OF THIS.', 'IS THE INSPECTOR.', 'FEELS BLUE.', 'HAS A PASSPORT.', 'IS RIPE.', 'LOOKED ONCE.'],
]
export const comes = (level: number, who: number, n: number): string => {
  const line = COMES[level % COMES.length]![who]
  return line ? `OX NUMBER ${n} ${line.replace('@', `${n - 1}`)}` : `THAT IS ${n} OXEN.`
}
/** Each time round Greg notices a little more. */
export const ROUNDS = ['', 'GREG DID NOT NOTICE.', 'GREG NOTICED SOMETHING.', 'GREG ASKS IF THAT WAS NEEDED.', 'GREG HAS STOPPED COUNTING.']
/** The eight who ride along when nobody else is there. */
export const NAMES = ['okayholdon', 'TrainGuy', 'bread', 'bread2', 'olga_k', 'soup_dealer', 'BigRob77', 'fish']
export const nameOf = (s: State, who: number): string => (s.names?.[who] ?? NAMES[who % 8]!).toUpperCase().slice(0, 12)
