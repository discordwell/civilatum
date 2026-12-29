import { say } from '../../ride/moments'
import type { State } from '../../types'
import type { Run } from './run'

// The storyteller: one line at a time, in capitals, with a full stop, at most 32 letters. It is typed, stays a while and goes.

/** These ask for a key. The one that counts now goes before all news, and stays until he has done it. */
export const START = 'PRESS W FOR WEST.'
export const CALL = 'PRESS E. THEY ARE WAITING.'
export const MORE = 'E FOR MORE. W TO GO.'
export const HOLD = 'HOLD SPACE OR LOSE GREG.'
export const LEAN = 'A OR D. EVERYBODY LEANS.'
const ASKS: readonly string[] = [START, CALL, MORE, HOLD, LEAN]
/** Ticks after a call for the news of whoever has come, before one asks for the next. */
const NEWS = 140
function asks(r: Run, s: State): string | null {
  if (r.now === 'road') return !r.off && s.tick > 60 ? START : null
  // Only Greg sits there; or others too, and what there is to say about them has been said. And nobody is on his way.
  if (r.now === 'sits') return !herdOf(r).length || r.oxen.some((o) => o.where === 'leaps') ? null : r.tower.length === 1 ? CALL : r.called > NEWS ? MORE : null
  // On the first trip, before anybody else gets on: what those two keys do on the water.
  if (r.now === 'floats' && !r.level && !r.leans && r.float.d > 7 && r.float.d < 42) return LEAN
  return r.now === 'floats' && r.bridge && !r.bridge.done && !r.float.round ? HOLD : null
}
/** Who waits at the bank. */
export const herdOf = (r: Run): number[] => r.oxen.flatMap((o, i) => (o.where === 'waits' && !o.d ? [i] : []))

/** Letters a second; ticks a line stays, and how soon another may push it away. */
export const TYPE = { speed: 40, stays: 132, least: 66 }
/** Ticks since the line there is now was typed out: below 0 it is not yet. */
const age = (r: Run, s: State): number => (r.line ? s.tick - r.line.tick - (r.line.text.length / TYPE.speed) * 60 : Infinity)
/** This line is there to be read, all of it. */
export const reads = (r: Run, s: State, text: string): boolean => r.line?.text === text && age(r, s) >= 0

export function tell(r: Run, s: State, text: string): void {
  r.said.push(text)
  if (r.said.length > 40) r.said.shift()
  if (age(r, s) > TYPE.least && !ASKS.includes(r.line?.text ?? '')) r.line = { text, tick: s.tick }
  else if (r.next.length < 3) r.next.push(text)
}
/** Once in a run. */
export const once = (r: Run, s: State, text: string): void => { if (!r.said.includes(text)) tell(r, s, text) }
/** Whatever was still to be said is not: something greater has begun. */
export const hush = (r: Run): void => { Object.assign(r, { line: null, next: [] }) }

export function lines(r: Run, s: State): void {
  const ask = asks(r, s)
  // He has done it, or it is too late for it.
  if (r.line && r.line.text !== ask && ASKS.includes(r.line.text)) r.line = null
  const old = age(r, s)
  if (old < 0 && s.tick % 4 === 0) say(s, 'type', 1, s.ride.at)
  if (r.line && r.line.text === ask) return
  const text = ask ?? r.next[0]
  if (old > TYPE.least && text) {
    if (!ask) r.next.shift()
    r.line = { text, tick: s.tick }
  } else if (old > TYPE.stays) r.line = null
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
