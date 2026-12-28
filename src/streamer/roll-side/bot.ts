// Plays the wheel from its state alone: the stream's autopilot. Well enough to reach the flag most times, not perfectly.
import { BEND, LIP, LONG, TOTAL, WAGON, middleAt, placeAt, startOf } from './course'
import { thunkIn } from './state'
import { JUMP, LEAN } from './tuning'
import type { RollInput, RollState } from './types'

/** A place to jump: from where, past what, with how much crouch (0 to 1), how fast to be there, and the run-up it takes. */
export interface Leap {
  at: number
  past: number
  power: number
  speed: number
  run: number
}
const on = (shelf: number, at: number): number => startOf(shelf) + at
const LEAPS: readonly Leap[] = [
  { at: on(0, 11.1), past: on(0, 12.4), power: 0.15, speed: 1, run: 1 },
  { at: on(0, 15.9), past: on(0, 17.2), power: 0.4, speed: 1.8, run: 2.5 },
  { at: on(1, 9.2), past: on(1, 10.8), power: 0.85, speed: 2.4, run: 3 },
  { at: on(2, 9.2), past: on(2, 10.6), power: 1, speed: 0, run: 0 },
  { at: on(2, 14.8), past: on(2, 17), power: 0.7, speed: 1.6, run: 1.5 },
  { at: on(3, LIP.at - 0.6), past: on(3, LIP.land - 0.8), power: 1, speed: 5, run: 7 },
]

/** What a player sees of the run. */
export type Seen = Pick<
  RollState,
  's' | 'u' | 'vy' | 'lean' | 'leanV' | 'worst' | 'ground' | 'phase' | 'fall' | 'turn' | 'breaks'
>

export interface Style {
  /** The speed it likes, and near a turn. */
  cruise: number
  turn: number
  /** How far the mouse may lean before the keys are for it alone. */
  care: number
  /** How far ahead it feels a lean coming. */
  feel: number
}
const STEADY: Style = { cruise: 4.1, turn: 3.3, care: 0.36, feel: 0.22 }
/** Now and then it feels lucky for a few seconds. That is when it wobbles, and sometimes falls. */
const LUCKY: Style = { cruise: 7, turn: 6, care: 0.84, feel: 0.04 }
const MOOD = { sec: 5, lucky: 0.3, shortCut: 0.45 }
const roll = (...n: number[]): number => {
  const x = Math.sin(n.reduce((a, b) => a * 57.3 + b * 12.9898, 1.7)) * 43758.5453
  return x - Math.floor(x)
}

/** The key for a wish. In a turn every key leads on, so whoever wants to slow down lets go. */
export function keyFor(v: Seen, want: number): number {
  const p = placeAt(v.s)
  if (!p.bend) return want * p.tx
  return want < 0 ? 0 : want * (p.tx < 0.3 === (p.shelf % 2 === 0) ? -1 : 1)
}
export const nextLeap = (s: number): Leap | null => LEAPS.find((l) => l.past > s) ?? null

/** On (1), back (-1) or neither, along the path. */
export function wish(v: Seen, style: Style): number {
  const lean = v.lean + v.leanV * style.feel
  const leap = nextLeap(v.s)
  const left = leap ? leap.at - v.s : 99
  // Before a long jump nobody brakes: the hill does the work, and a wobble is ridden out with the hands off.
  const flying = leap !== null && left < leap.run && leap.speed > 4.5
  if (Math.abs(lean) > style.care) return flying && Math.abs(v.lean) < LEAN.edge ? 0 : Math.sign(lean)
  // Back from the edge: hands off until it stands.
  if (v.worst > LEAN.edge && Math.abs(v.lean) > 0.35) return 0
  if (!v.ground) return 0
  // Too slow for the jump that comes, and no room left to gather speed: back, for a run-up.
  if (leap && left < leap.run && v.u < leap.speed * 0.8 * Math.sqrt(Math.max(0, 1 - left / leap.run)))
    return v.u > -2 ? -1 : 0
  const d = v.s % (LONG + BEND)
  const turning = v.s < TOTAL - LONG && d > LONG - 2.5
  const speed = turning ? style.turn : leap && left < leap.run ? Math.max(style.cruise, leap.speed + 0.4) : style.cruise
  return v.u < speed ? 1 : v.u > speed + 1.2 && !flying ? -1 : 0
}

/** Stood against something too steep to roll up: a hop on the spot, and the held key does the rest. */
export const HOP = 0.36
export const against = (s: RollState): boolean =>
  s.ground && Math.abs(s.u) < 0.8 && middleAt(s.s + 0.35) - middleAt(s.s) > 0.13

/** Over the wagon with a mind to go higher: Space goes down in the air and comes up as the canvas is reached. */
function shortCut(s: RollState): boolean | null {
  const d = s.s - startOf(WAGON.shelf)
  if (s.ground || d < WAGON.from - 2 || d > WAGON.to || s.vy > 0 || roll(s.seed, s.falls, 3) > MOOD.shortCut)
    return null
  return (s.y - middleAt(s.s)) / -s.vy > JUMP.buffer * 0.6
}

export function botInput(s: RollState): RollInput {
  if (s.phase !== 'ride') return { move: 0, jump: false }
  const lucky = roll(s.seed, Math.floor(s.t / MOOD.sec)) < MOOD.lucky
  const move = keyFor(s, wish(s, lucky ? LUCKY : STEADY))
  const up = shortCut(s)
  if (up !== null) return { move, jump: up }
  if (against(s)) return { move, jump: (s.held ?? 0) < HOP }
  const leap = nextLeap(s.s)
  if (!leap || s.u <= 0.6) return { move, jump: false }
  const need = leap.power * JUMP.charge
  const left = (leap.at - s.s) / s.u
  if (s.held === null) return { move, jump: s.ground && left < need && left > -0.1 && Math.abs(s.lean) < LEAN.edge }
  // Ready: a thunk that is nearly here is worth waiting for, if the edge is not nearer.
  const soon = thunkIn(s)
  const wait = s.held >= need && soon < 0.35 && soon < left + 0.1 && soon > JUMP.early
  return { move, jump: left > 0.02 && (s.held < need || left > 0.06 || wait) }
}
