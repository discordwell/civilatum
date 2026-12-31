import type { Input, State, Wheel } from '../types'
import { DT, clamp } from './tuning'

// He himself, on top of the cheese. Whoever presses a key has to see it in the next picture, and the cheese is far too heavy for
// that: so his body goes first, the cheese goes after it, and the eye comes last. It decides nothing: the ride never reads it.

export const newPoise = (): NonNullable<Wheel['body']> => ({ over: 0, overV: 0, fore: 0, foreV: 0, squash: 0, squashV: 0, dent: 0, dentV: 0, glee: 0, look: 0, looks: 0, next: 5, still: 0 })
export const poise = (r: Wheel): NonNullable<Wheel['body']> => (r.body?.looks === undefined ? (r.body = { ...newPoise(), ...r.body }) : r.body)

/** How stiff each of them is, a second, and how much of its swing it keeps: below 1 it goes past where it is going, and comes back. */
const OVER = [25, 0.42] as const
const FORE = [15, 0.5] as const
const SQUASH = [21, 0.4] as const
const DENT = [25, 0.41] as const
/** The cheese stays flat for so many ticks before it comes back up, at so many m/s it is as flat as it gets, and what somebody who jumps on makes of it. */
const FLAT = { stays: 4, hard: 9, most: 1.1 }
/** Saved: for so many ticks it goes upright by itself, much quicker than the ride does, and past it; and so hard it is thrown (radians a second for each of its lean). */
const SNAP = { ticks: 15, spring: [20, 0.55] as const, throws: 3.4 }
/** Space is down: so much of it at once, before he has really begun to crouch. */
const DUCKS = 0.3
/** Seconds his joy lasts. */
const GLAD = 1.6
/** He looks at you: so soon after something went well, for so long; and just so, over his shoulder, for so long, every so many seconds and at most as many again. */
const LOOK = { after: 0.12, lasts: 1.05, glance: 0.75, every: 6, more: 4, soon: 9 }

function spring(x: number, v: number, to: number, [k, damp]: readonly [number, number]): [number, number] {
  const next = v + ((to - x) * k * k - 2 * damp * k * v) * DT
  return [x + next * DT, next]
}

/** After the ride has moved: what he does about it. `was` is how fast he was a tick ago. */
export function stepBody(r: Wheel, key: Required<Input>, edge: number, was: number): void {
  const b = poise(r)
  const out = clamp(Math.abs(r.lean) / edge)
  // Into the bend with all he has; there he hangs on, and does not lie down any further. The other way, out of trouble, he throws himself twice as hard.
  const saves = key.lean * r.lean < 0 ? 1 + 0.5 * r.danger : 1 - 0.45 * out
  ;[b.over, b.overV] = spring(b.over, b.overV, key.lean * saves, OVER)
  const push = r.air ? 0 : clamp(((r.v - was) / DT) / 9, -1, 1)
  ;[b.fore, b.foreV] = spring(b.fore, b.foreV, push, FORE)
  const ducks = r.air ? 0 : key.jump ? DUCKS + (0.75 - DUCKS) * r.crouch : r.wait ? 0.75 : 0
  ;[b.squash, b.squashV] = spring(b.squash, b.squashV, ducks, SQUASH)
  b.squash = clamp(b.squash, -0.8, 1)
  if (b.flat) [b.flat, b.dent, b.dentV] = [b.flat - 1, b.dent + ((b.deep ?? b.dent) - b.dent) * 0.6, 0]
  else [b.dent, b.dentV] = spring(b.dent, b.dentV, 0, DENT)
  if (b.snaps || b.back || b.backV) {
    b.snaps = Math.max(0, (b.snaps ?? 0) - 1)
    ;[b.back, b.backV] = spring(b.back ?? 0, b.backV ?? 0, b.snaps ? -r.lean : 0, SNAP.spring)
    if (!b.snaps && Math.abs(b.back) + Math.abs(b.backV) * 0.05 < 0.002) b.back = b.backV = 0
  }
  b.glee = Math.max(0, b.glee - DT / GLAD)
  b.still = Math.abs(r.v) < 0.25 && !key.drive && !r.air ? (b.still ?? 0) + 1 : 0
  looks(r, b, key)
}

/** Never while he has to look where he is going; and over his shoulder only when there is nothing else to do. */
function looks(r: Wheel, b: NonNullable<Wheel['body']>, key: Required<Input>): void {
  if (!r.danger && !r.air && Math.abs(r.v) > 4 && !key.lean && Math.abs(r.lean) < 0.2) b.next -= DT
  if (b.next <= 0) {
    b.next = LOOK.every + LOOK.more * Math.abs(Math.sin(r.turn * 3))
    b.looks = Math.max(b.looks, LOOK.glance)
  }
  b.looks = Math.max(0, b.looks - DT)
  const to = !r.danger && b.looks > 0 && b.looks <= LOOK.lasts ? 1 : 0
  b.look += (to - b.look) * (1 - Math.exp(-DT * LOOK.soon))
}

/** He comes down on it, or runs into something: pressed together in this very picture, deepest in the next one or the one after. `hard` 0 to 1; `v` how fast he came down, m/s. */
export function press(r: Wheel, hard: number, v = 12 * (hard - 0.25)): void {
  const b = poise(r)
  b.squash = Math.max(b.squash, 0.55 * hard)
  b.squashV = Math.max(b.squashV, 24 * hard)
  // The cheese gives at once, is flat for a moment, and only then swings back: that is what it weighs.
  b.deep = Math.max(b.flat ? b.deep ?? 0 : 0, Math.min(FLAT.most, Math.max(0, v / FLAT.hard) ** 0.8))
  b.dent = Math.max(b.dent, 0.7 * b.deep)
  b.flat = FLAT.stays
}
/** Out of trouble: the last of the way up it snaps, for whoever looks. The ride takes the time it always took. */
export function snap(r: Wheel): void {
  const b = poise(r)
  b.snaps = SNAP.ticks
  b.backV = (b.backV ?? 0) - r.lean * SNAP.throws
}
/** How far it leans as one sees it. */
export const leanOf = (r: Wheel): number => r.lean + (r.body?.back ?? 0)
/** Off the ground he is drawn out long. */
export function stretch(r: Wheel, much: number): void {
  Object.assign(poise(r), { squash: -0.45 * much, squashV: -9 * much })
}
export function delight(r: Wheel, much: number): void {
  const b = poise(r)
  b.glee = Math.max(b.glee, clamp(much))
  b.looks = LOOK.lasts + LOOK.after
}

// ---- a blink

/** Time passes slower for him and his cheese, for so many ticks. */
export function blink(r: Wheel, ticks: number, rate: number): void {
  if (!r.blink || r.blink.left < ticks) r.blink = { left: Math.round(ticks), rate }
}
/** How long this tick is for him. */
export const dtOf = (r: Wheel): number => (r.blink ? DT * r.blink.rate : DT)
/** At the end of a tick. It ends softly: the last few are less slow. */
export function blinked(r: Wheel): void {
  if (!r.blink) return
  const { left, rate } = r.blink
  r.blink = left <= 1 ? null : { left: left - 1, rate: left <= 2 ? (1 + rate) / 2 : rate }
}

/** For whoever asks how he stands in a run that was saved before all this. */
export const bodyOf = (s: State): NonNullable<Wheel['body']> => (s.ride.kind === 'wheel' && s.ride.body) || newPoise()
