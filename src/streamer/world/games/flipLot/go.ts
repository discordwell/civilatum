import type { Down } from './boing'

// A go: all that happens from the moment the wheels leave the ground until he sits, or the car has rolled for a second. Its
// name is a sentence that gets longer. Its points are added up, and then multiplied by how many different words it has.

/** What happened, for the points and for the name. */
export type Did =
  | 'front' | 'back' | 'behind' | 'around' | 'up' | 'boing' | 'loop' | 'lip' | 'out' | 'without' | 'pin' | 'strike' | 'cannon' | 'brakes'
  | 'sea' | 'jury' | 'bucket' | 'car' | 'moon' | Down

const POINTS: Partial<Record<Did, number>> = {
  front: 100, back: 100, behind: 50, around: 50, boing: 100, loop: 200, lip: 100, pin: 40, strike: 400, cannon: 300, sea: 200, jury: 500, bucket: 1000,
  car: 600, moon: 1000,
}
/** For each metre: of height, and of flying without the car. */
const METRE = 10
/** At most so many words count. */
const MOST = 6

const turned = (n: number, one: string): string => (n < 2 ? one : n < 3 ? `DOUBLE ${one}` : n < 4 ? `TRIPLE ${one}` : `TOO MANY ${one}S`)
/** What each is called, when it has happened `n` times in this go. Null: it only counts. */
const SAYS: Record<Did, (n: number) => string | null> = {
  front: (n) => turned(n, 'FRONTFLIP'),
  back: (n) => turned(n, 'BACKFLIP'),
  behind: () => 'LOOK BEHIND YOU',
  around: () => 'ONE LOOK AROUND',
  up: () => 'JUST UP',
  boing: (n) => Array(Math.min(n, 3)).fill('BOING').join(' '),
  loop: () => 'ONCE AROUND',
  lip: () => 'OTHER SIDE',
  nose: () => 'DENTIST', roof: () => 'TABLE', tail: () => 'CHAIR', wheels: () => 'PARKED', side: () => null,
  out: () => 'GOT OUT', without: () => 'WITHOUT THE CAR',
  pin: (n) => (n === 1 ? '1 PIN' : `${n} PINS`), strike: (n) => Array(Math.min(n, 3)).fill('STRIKE').join(' '),
  cannon: () => 'IN THE OUT', brakes: () => 'BRAKES', sea: () => 'SWIMMING', jury: () => 'MEETING THE JURY', bucket: () => 'BUCKET',
  car: () => 'BACK IN THE CAR', moon: () => 'MOON',
}
/** These take the place of an earlier word: a whole look round was half a one before. */
const INSTEAD: Partial<Record<Did, Did>> = { around: 'behind', strike: 'pin' }

export interface Go {
  /** The tick its wheels left the ground. */
  from: number
  /** Its words as they came, and how often each has happened. */
  words: { did: Did; text: string }[]
  n: Partial<Record<Did, number>>
  /** Points before they are multiplied, without the metres. */
  sum: number
  /** Metres: the highest it has been, and how far he has flown without the car. */
  high: number
  far: number
  /** The tick of its latest word, and at which it was over. */
  said: number
  over: number | null
}
export const begin = (tick: number): Go => ({ from: tick, words: [], n: {}, sum: 0, high: 0, far: 0, said: 0, over: null })

export function did(g: Go, what: Did, tick: number): void {
  const n = (g.n[what] = (g.n[what] ?? 0) + 1)
  // The fourth of a kind and every one after it is worth a fifth: whoever wants more does something else.
  g.sum += (POINTS[what] ?? 0) * (n > 3 && what !== 'pin' ? 0.2 : 1)
  const text = SAYS[what](n)
  if (text === null || (what === 'pin' && g.n.strike)) return
  // He went up and nothing else: until something else happens.
  if (what !== 'up') g.words = g.words.filter((w) => w.did !== 'up')
  else if (g.words.length) return
  const at = g.words.findIndex((w) => w.did === what || w.did === INSTEAD[what])
  if (at < 0) g.words.push({ did: what, text })
  else if (g.words[at].text !== text) g.words[at] = { did: what, text }
  else return
  g.said = tick
}

export const times = (g: Go): number => Math.max(1, Math.min(MOST, g.words.length))
export const points = (g: Go): number => Math.round(g.sum + (g.high + g.far) * METRE) * times(g)
export const name = (g: Go): string => g.words.map((w) => w.text).join(', ')
/** A bump in the floor is no go. */
export const counts = (g: Go): boolean => g.words.length > 0
