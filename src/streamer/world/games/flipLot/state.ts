import type { V3 } from '../../types'
import type { Press } from './boing'
import type { Go } from './go'
import type { Letter } from './letters'
import type { Stand } from './shoulder'
import type { Wish } from './wish'

// An evening: from the first tip over the edge until the sun is on the sea. Then the jury comes down to his nose. Three tens,
// and it is won: the first always gives 10, the second when the evening's points have reached what he asks for, the third
// when he has seen what he wants to see.

export const EVENING = {
  /** Seconds of the first and of each after it; and how much is left at most once everything the jury wants has happened. */
  long: [100, 60], rest: 12,
  /** What the second wants, by level, and then so much more each. After an evening that is not enough he asks for less: this much of it. */
  points: [13000, 17000, 21000, 25000, 28000], more: 3000, most: 46000, less: [1, 0.25, 0.08, 0.03],
  /** Points for each of the second's marks for one go. */
  mark: 750,
}
/** Ticks of the show of three paddles: until the first, from one to the next, and how long they stay; when the third turns his round, and how much longer he holds it up for that. */
export const SHOW = { first: 24, next: 9, up: 96, turns: 46, asks: 40 }

/** So many ticks the name of a go stays in the picture after it. */
export const NAMED = 200

export interface Marks {
  tick: number
  marks: [number, number, number]
  /** The go had what the third wishes for: he shows nothing and writes something down. */
  got: boolean
}
export interface Last { name: string; points: number; times: number; tick: number; got: boolean }
export interface Evening {
  level: number
  /** Evenings in this playtest that were not enough. */
  round: number
  paused: boolean
  phase: 'title' | 'play' | 'verdict' | 'won' | 'back'
  /** Ticks in this phase, and all of them. */
  t: number
  age: number
  /** Ticks until the sun is on the sea. */
  left: number
  total: number
  target: number
  wish: Wish
  seen: boolean
  go: Go | null
  last: Last | null
  best: { name: string; points: number } | null
  show: Marks | null
  press: Press | null
  /** Which pins lie there, by their number in the map, and how many of them fell in this go. */
  pins: number[]
  downed: number
  /** One that still falls and does not count any more. */
  late: number
  /** Whole turns and half spins of this flight that have been counted. */
  flips: number
  halves: number
  /** Metres on his belly, and where he was a tick ago. */
  slid: number
  was: { him: V3 | null; v: V3; jump: boolean; key: boolean; ground: number; tick: number }
  /** Where the bucket stands: its number in the park's list. */
  bucket: number
  /** The tick at which it comes down over him, 0 as long as it does not. */
  scoop: number
  letters: Letter[]
  /** Where the three have placed themselves, from when he comes down until he sits in his car again. */
  stand: Stand | null
  /** Ticks he has waited for them at the end of an evening. */
  waits: number
  /** The tick at which the third has turned his paddle round for the first time, 0 before: from then on it hangs in the corner of the picture. */
  told: number
  /** Ticks without a key; and how long the car has stood still. */
  idle: number
  rests: number
  /** Ticks since the last go of the evening was over, 0 before. */
  over: number
  /** The eye has gone over to the jury: 0 to 1. */
  near: number
  /** The eye has gone after him alone: 0 to 1, and which way it looks. */
  out: number
  look: number
  /** The car hops round: ticks left, how far in each, and where to. */
  turn: { left: number; by: number; to?: readonly [x: number, z: number] } | null
  /** The tick at which the cannon has shot the car up to the deck, until it is there. */
  shot: number
  /** Until this tick no pin throws him out: he has only just sat down. */
  sat: number
  /** Where he has been trying to get away from, and for how many ticks. */
  hangs: { x: number; y: number; z: number; t: number }
  /** How high he sat when his belt took him along. */
  seat: number | null
  /** Pins that go down into the floor. */
  sinks: number[]
  /** Which keys he has found: their hints go. */
  used: { go?: boolean; out?: boolean; sail?: boolean }
  /** Where the car stood when everybody began to bounce. */
  floor: number
}

const nth = (list: readonly number[], n: number): number => list[Math.min(n, list.length - 1)]!
/** Ticks of an evening. */
export const longOf = (round: number): number => nth(EVENING.long, round) * 60
export const targetOf = (level: number, round: number): number => {
  const whole = Math.min(EVENING.most, nth(EVENING.points, level) + Math.max(0, level - 4) * EVENING.more)
  return Math.round((whole * nth(EVENING.less, round)) / 100) * 100
}
