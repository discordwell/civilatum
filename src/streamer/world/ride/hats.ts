import { atIn } from '../../deadwatch/ending/mesh'
import { hatOf, rises } from '../hero/hats'
import type { HatSpot, State, V3, World } from '../types'
import { delight } from './body'
import { say } from './moments'
import { DT, clamp } from './tuning'

// The tower on his head. Each hat sways against the one below it: `sway` is how far, ahead and to the right, in metres.

/** Those on his head, from the bottom up: none while they hang on his back. Whoever asks how high he is, or where somebody sits, asks here and not `s.hats`. */
export const onHead = (s: State): readonly string[] => (s.slung?.back ? [] : s.hats)
/** Ticks in which they slip onto his back, and in which they are back on his head; so long he waits until whoever has sat there is out of the way. */
export const SLIPS = 26, FLICKS = 34, WAITS = 40

const NEAR = 1.8, AWAY = 7
/** One that has to be climbed to lies at his feet, or at most so much higher. */
const UP_THERE = 0.6

/** Where a hat lies now: some sit on somebody who walks about. Null while he is asleep or has no body, and for a prize, which lies nowhere. */
export function hatAt(w: World, s: State, h: HatSpot): V3 | null {
  if (h.given) return null
  if (!h.on) return h.at
  const me = s.cast[h.on]
  const body = me === undefined ? null : w.actors.find((a) => a.id === h.on)?.body?.(me)[0]
  return body ? atIn(body.f, h.at) : null
}

/** It is his from now on; `at` is where it was. */
export function take(s: State, hat: string, at: V3): void {
  if (s.found.includes(hat)) return
  s.found.push(hat)
  puts(s, hat, at)
}
function puts(s: State, hat: string, at: V3): void {
  s.hats.push(hat)
  s.sway.push([0, 0])
  s.swayV.push([0, 0])
  if (s.ride.kind === 'wheel') delight(s.ride, 1)
  say(s, 'hat', 4, at, 1, hat)
}
/** The lowest of them stays where he has just found another: that lay at the place of `spot`. */
function lays(s: State, spot: string): void {
  const hat = s.hats.shift()!
  s.sway.shift()
  s.swayV.shift()
  s.laid = { ...s.laid, [spot]: { hat, tick: s.tick, near: true } }
}
/** He comes back with more than he wears here, from another day or out of a game that was saved when the tower had no end: the last ones he has on, and the others lie where he had found them. */
export function wearsLast(s: State, most: number): void {
  if (s.hats.length <= most) return
  const less = s.hats.splice(0, s.hats.length - most)
  s.sway.splice(0, less.length)
  s.swayV.splice(0, less.length)
  s.laid = { ...s.laid, ...Object.fromEntries(less.map((hat) => [hat, { hat, tick: -1e6, near: false }])) }
}

export function stepHats(w: World, s: State): void {
  const r = s.ride, most = w.map.wears
  if (most) wearsLast(s, most)
  if (!s.fall && !s.auto) for (const h of w.hats) {
    const laid = s.laid?.[h.hat]
    if (s.found.includes(h.hat) && !laid) continue
    const at = hatAt(w, s, h)
    // What he has just laid down he does not pick up again before he has been away.
    if (laid?.near) laid.near = !!at && Math.hypot(at[0] - r.at[0], at[2] - r.at[2]) < AWAY
    if (!at || laid?.near || Math.abs(at[0] - r.at[0]) > NEAR || Math.abs(at[2] - r.at[2]) > NEAR) continue
    if (at[1] < r.at[1] - 1 || at[1] > r.at[1] + (h.climb ? UP_THERE : 4.2) || (h.climb && r.kind === 'wheel' && r.air > 0)) continue
    if (laid) puts(s, laid.hat, at)
    else take(s, h.hat, at)
    if (most && s.hats.length > most) lays(s, h.hat)
    else if (laid) delete s.laid![h.hat]
  }
  if (most) slings(s)
  sways(s)
}
/** Somebody gets on: onto his back with them, before he sits. He has got off: a moment later he flicks them up over his head, and is pleased with himself. */
function slings(s: State): void {
  const it = s.slung
  if (s.rider) {
    if (it?.back) delete it.free
    else s.slung = { back: true, tick: s.tick }
  } else if (it?.back && !s.fall) {
    it.free ??= s.tick
    if (s.tick - it.free < WAITS) return
    s.slung = { back: false, tick: s.tick }
    if (s.hats.length && s.ride.kind === 'wheel') delight(s.ride, 1)
  } else if (it && !it.back && s.tick - it.tick === FLICKS && s.hats.length) {
    // They come down on his head, and give.
    for (const v of s.swayV) v[0] += 1.8
    say(s, 'plop', 1, s.ride.at, 0.5)
  }
}

const T = { stiff: 62, less: 0.1, damp: 2.6, nod: 0.022, most: 0.8, jolt: 1.6 }

/** What shakes the tower in this tick: how far he tips over, how he gets going or brakes, and how hard he has come down or run into something. */
export interface Shove { tips: number; push: number; hard: number }
export function shoveOf(s: State): Shove {
  const r = s.ride
  const wheel = r.kind === 'wheel' && !s.fall ? r : null
  // Getting going throws it back, braking ahead.
  const { drive } = s.input
  const last = s.moments.at(-1)
  return {
    tips: wheel ? wheel.leanV * DT : 0,
    push: s.fall || r.air ? 0 : drive > 0 ? 6 * Math.max(0, 1 - r.v / 8) : drive < 0 && r.v > 0.3 ? -5 : r.v > 0.3 ? -2 : 0,
    hard: last?.tick === s.tick && (last.kind === 'land' || last.kind === 'bump') ? last.power : 0,
  }
}
/** Number `i` of the tower goes after whatever is below it, which is tilted by `under`: a hat, or somebody who sits on them (isle/pile.ts). */
export function follows(at: [number, number], v: [number, number], i: number, [bx, bz]: readonly [number, number], { tips, push, hard }: Shove): void {
  const stiff = T.stiff / (1 + i * T.less)
  if (hard) v[1] += (i % 2 ? -1 : 1) * hard * T.jolt
  v[0] += ((bx - at[0]) * stiff - v[0] * T.damp - push * T.nod * 10) * DT
  v[1] += ((bz - at[1]) * stiff - v[1] * T.damp) * DT
  at[0] = clamp(at[0] + v[0] * DT, -T.most, T.most)
  at[1] = clamp(at[1] - tips + v[1] * DT, -T.most, T.most)
}

/**
 * Each hat goes after the one below it, a little later and a little too far. `sway` is how far it is tilted against his head,
 * ahead and to the right, in radians: when he leans over the tower stays where it was, and then comes after him, from the bottom up.
 */
function sways(s: State): void {
  if (!s.sway.length) return
  const shove = shoveOf(s)
  let under: readonly [number, number] = [0, 0]
  s.sway.forEach((at, i) => {
    follows(at, (s.swayV[i] ??= [0, 0]), i, under, shove)
    under = at
  })
}

/** How high it all is above his own head, in metres: hats, and who sits on them. */
export const towerHigh = (s: State): number => onHead(s).reduce((high, id, i, all) => high + rises(hatOf(id), i < all.length - 1 ? hatOf(all[i + 1]!) : undefined) / (1 + 0.052 * i), 0) + (s.load?.tall ?? 0)
