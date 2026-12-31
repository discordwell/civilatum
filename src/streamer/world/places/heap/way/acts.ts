import { G, TURN, wrap } from '../../../ride/tuning'
import { heavy } from '../../../ride/wheel'
import type { State, Wheel } from '../../../types'
import { gateOf } from '../gate'

// The seven acts, by metres along the way (route.ts). Between two of them there are five metres in which nothing happens.

export type ActId = 'crooked' | 'planks' | 'tyres' | 'gusts' | 'bounce' | 'cloud' | 'ramp'
export interface Act { id: ActId; from: number; to: number; /** Half the width of the road there. */ half: number; /** There is nothing on the mountain's side of it either. */ both?: boolean; /** The road is gone, and under it is a hole. */ hole?: boolean }
export const ACTS: readonly Act[] = [
  { id: 'crooked', from: 39, to: 63, half: 3.7 },
  { id: 'planks', from: 70, to: 104, half: 1.9, both: true, hole: true },
  { id: 'tyres', from: 109, to: 143, half: 3.7 },
  { id: 'gusts', from: 148, to: 181, half: 3.6 },
  { id: 'bounce', from: 187, to: 216.5, half: 2.9, both: true, hole: true },
  { id: 'cloud', from: 229, to: 256, half: 3.5 },
  { id: 'ramp', from: 271, to: 288, half: 1.35, both: true },
]
/** The first slope, from the doormat to where the first thing wants to tip him over. Nobody falls there; from `kerb` on toy bricks lie along its outside (kerb.ts). */
export const JOY = { from: 19, kerb: 30, to: 66.5 }
/** Half the width of what leads onto the first plank: as broad as the road, and then narrower. */
export const MOUTH = { from: 67.6, to: 74 }
export const plankHalf = (d: number): number => Math.max(1.9, 3.7 - Math.max(0, (d - MOUTH.from - 1) / (MOUTH.to - MOUTH.from - 1)) * 1.8)
/** Half the width of the ramp, so many metres along the way: broad where one comes onto it, and before the ring. */
export const rampHalf = (d: number): number => Math.min(3.2, Math.max(1.35, 3.2 - (d - 273) * 0.3, Math.min(2, 1.35 + (d - 285) * 0.25)))
/** From this one on nobody gets through with W alone. */
export const STORM = ACTS.findIndex((a) => a.id === 'cloud')
/** Half the width of the way there, `d` metres along it. */
export const halfAt = (k: number, d: number): number => (k < 0 ? 4 : ACTS[k]!.id === 'ramp' ? rampHalf(d) : ACTS[k]!.id === 'planks' ? plankHalf(d) : ACTS[k]!.half)
export const actAt = (d: number): number => ACTS.findIndex((a) => d >= a.from && d <= a.to)

export const WAY_ID = 'heap.way'
export interface Referee {
  /** The act he is in or was in last, and the tick at which he came into it. */
  act: number
  since: number
  /** How often each has thrown him off since he last got through it, and how often one has since he last steered. */
  falls: number[]
  alone?: number
  /** The last tick at which he was on the way. */
  on: number
  off: unknown
  /** The tick at which he last steered. */
  steered: number
  /** An act has thrown him down although he is still over it: to the left or to the right. */
  lost?: -1 | 0 | 1
  /** His falls up here of late, the latest last (spots.ts); how many of them near where he is now; and the tick at which he was back on his wheel after the last one. */
  spills: Spill[]
  again: number
  rose: number
  /** When he last faced up the road, or across it. */
  up: number
  /** How many of the acts he has been through, ever: in the one after them he sees his keys when it pushes him (hands.ts, `needs`). */
  knows: number
  /** Where the highest act begins that he has ever come into, in metres along the way; 0: none yet. What he has reached stays his (isle/first/comers/scruff.ts). */
  best: number
}
/** One fall: how far along the way, and when. */
export interface Spill { d: number; tick: number }
export const refereeOf = (s: State): Referee | undefined => s.cast[WAY_ID] as Referee | undefined
/** He has rolled down the road for so many ticks that he means it: else he has only been spun round, and gets up with his face up the road. What he hangs, lies or is carried does not count (referee.ts). */
const TURNED = 130
export const goesDown = (s: State): boolean => s.tick - (refereeOf(s)?.up ?? s.tick) > TURNED

/** So many ticks after he last pressed A or D he counts as somebody who does not steer. */
const TRIES = 1200
export const steersNot = (s: State, me: Referee): boolean => s.tick - me.steered >= TRIES
const FORCE = 1.4, LOAD = 0.4
/** For so many ticks nothing hits whoever is back on his wheel; what pushes him comes back little by little, from the first of these on. He had been knocked over four times in five seconds, always by the
 * next tyre while he was getting up (a stranger, 2026-12-31). */
const SPARES = { from: 60, to: 150 }
export const spared = (s: State): boolean => !!s.fall || s.tick - (refereeOf(s)?.rose ?? -1e9) < SPARES.to
const breath = (s: State): number => {
  const me = refereeOf(s)
  // Nobody creeps up the last two of them with W alone, from one breath to the next.
  if (!me || (me.act >= STORM && steersNot(s, me))) return 1
  return Math.max(0, Math.min(1, (s.tick - me.rose - SPARES.from) / (SPARES.to - SPARES.from)))
}
/** In 1.0 everything pushes a quarter harder than in the beta, and comes so much sooner after what came before. */
export const pace = (s: State): number => (gateOf(s)?.shut ? 1 : 1.25)
/** How hard an act pushes: harder the more he carries on his head. From his second fall in it, or near where he is now, on a third less each time,
 * for whoever steers. */
export function hard(s: State, i: number): number {
  const me = refereeOf(s)
  const falls = me && !steersNot(s, me) ? Math.max(me.falls[i] ?? 0, me.again) : 0
  return FORCE * pace(s) * (1 + LOAD * heavy(s)) * (2 / 3) ** Math.max(0, falls - 1) * breath(s)
}

/** What a push of 1 does in a second: how it leans him over, and the more the farther he is over; turns him and carries him aside. Who leans against it lies in it: so far over, held so firmly. */
const PUSH = { lean: 7, upsets: 15, turn: 0.35, slides: 2.4, lies: 0.4, holds: 42 }
/** How fast a wheel turns for its lean (ride/wheel.ts), radians a second to the right. */
export const bends = (r: Wheel): number => (G * TURN.gain * Math.tan(Math.max(-0.7, Math.min(0.7, r.lean)))) / Math.hypot(r.v, TURN.slow)
/**
 * Something pushes him to the `side` (1: to the right), `k` 1 as hard as he can stand: it leans him over, turns his nose and carries him aside, and with
 * his paws off the keys he goes. Whoever leans against it lies in it, a long way over, and goes straight on for as long as it holds him: `keeps` how straight; `slides`, how much of it carries him aside. `tips`: it only
 * leans him over, so much of it, and he still goes the way he went: then there is time to save it.
 */
export function shove(s: State, r: Wheel, side: number, k: number, { keeps = 0.92, slides = 1, tips = 0 } = {}): void {
  if (r.air || s.fall || s.held || k <= 0) return
  const against = Math.min(1, Math.max(0, -r.shift * side) * 1.25)
  // Whoever is pressing the other way just then is blown over anyway: it does not need to help him.
  const along = Math.min(1, Math.max(0, r.shift * side) * 1.25)
  const hold = Math.min(1, k)
  r.leanV += ((1 - against) * k * side * ((1 - 0.65 * along) * PUSH.lean + (1 - along) * Math.max(0, r.lean * side) * PUSH.upsets) + against * hold * PUSH.holds * (-side * PUSH.lies * (0.3 + 0.7 * hold) - r.lean)) / 60
  // The wind on his side keeps his nose where it is, however he leans.
  r.yaw += ((against * keeps + (1 - against) * (r.lean * side > 0 ? tips : 0)) * hold * bends(r) - (1 - against) * (1 - tips) * side * k * PUSH.turn) / 60
  const by = (side * k * PUSH.slides * slides * (1 - 0.7 * against)) / 60
  r.at = [r.at[0] + Math.sin(r.yaw) * by, r.at[1], r.at[2] + Math.cos(r.yaw) * by]
}

/** Whoever has just steered, and lets go, comes round to the way the road runs: so he does not steer himself off the other side. And whom an act has thrown off
 * before finds the middle of it a little, the more often the more. Whoever does not steer at all gets nothing of either. `yaw`: how the road runs. */
export function straightens(s: State, r: Wheel, k: number, yaw: number, aside: number): void {
  const me = refereeOf(s)
  const ago = me ? s.tick - me.steered : Infinity
  if (!me || r.air || s.input.lean || ago > TRIES) return
  const off = wrap(yaw - r.yaw)
  if (Math.abs(off) > 1.1) return
  // Between two acts he has a breath: there the road has him as every other road does.
  const helps = k < 0 ? 3.2 : Math.min(4, me.falls[k] ?? 0)
  // On something narrow at once: there a key is a step to the side, and no more.
  if (ago < 100) r.yaw += (off * (ACTS[k]?.both ? 4 : 1.6)) / 60
  if (helps) r.yaw += ((off + Math.max(-0.5, Math.min(0.5, (aside / (ACTS[k]?.half ?? 4)) * 0.6))) * 0.9 * helps) / 60
}

/** Whoever has fallen here before comes upright again sooner, and does not see why; not against a key that wants him over. */
export function rights(r: Wheel, again: number): void {
  if (again > 1 && !r.air) r.leanV -= (r.lean * 5 * Math.min(2, again - 1) * (1 - Math.max(0, r.shift * Math.sign(r.lean)))) / 60
}

/** He is a little quicker on his feet here than on the roads below: a key leans him sooner. */
export function lively(s: State, r: Wheel, k = 2): void {
  if (!r.air && !s.fall && !s.held) r.leanV += (r.shift * k) / 60
}
