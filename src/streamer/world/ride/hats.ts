import { atIn } from '../../deadwatch/ending/mesh'
import { hatOf, rises } from '../hero/hats'
import type { HatSpot, State, V3, World } from '../types'
import { delight } from './body'
import { say } from './moments'
import { DT, clamp } from './tuning'

// The tower on his head. Each hat sways against the one below it: `sway` is how far, ahead and to the right, in metres.

const NEAR = 1.8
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
  s.hats.push(hat)
  s.sway.push([0, 0])
  s.swayV.push([0, 0])
  if (s.ride.kind === 'wheel') delight(s.ride, 1)
  say(s, 'hat', 4, at, 1, hat)
}

export function stepHats(w: World, s: State): void {
  const r = s.ride
  if (!s.fall && !s.auto) for (const h of w.hats) {
    if (s.found.includes(h.hat)) continue
    const at = hatAt(w, s, h)
    if (!at || Math.abs(at[0] - r.at[0]) > NEAR || Math.abs(at[2] - r.at[2]) > NEAR) continue
    if (at[1] < r.at[1] - 1 || at[1] > r.at[1] + (h.climb ? UP_THERE : 4.2) || (h.climb && r.kind === 'wheel' && r.air > 0)) continue
    take(s, h.hat, at)
  }
  sways(s)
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
export const towerHigh = (s: State): number => s.hats.reduce((high, id, i) => high + rises(hatOf(id), i < s.hats.length - 1 ? hatOf(s.hats[i + 1]) : undefined) / (1 + 0.052 * i), 0) + (s.load?.tall ?? 0)
