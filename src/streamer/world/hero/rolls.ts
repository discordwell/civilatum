import { clamp, ease, mix, wrap } from '../../roll/math'
import { add, type Frame } from '../../deadwatch/ending/mesh'
import { edgeAt } from '../fx/gives'
import { axle, GAP } from '../isle/pocket/kind'
import { bodyOf as poise } from '../ride/body'
import type { State, V3, Wheel } from '../types'

// What the cheese weighs as it rolls, for the eye alone and on the alp alone: the ride knows nothing of it. Eight kilos that have a piece missing do not go round like a tyre. It stands on its one end, falls onto both, rests there for
// a moment, and climbs over the other; where it touches it gives; and a hard landing leaves it flat below for a moment.

/** Near the bottom, with both its ends down, it turns so much slower than it rolls; before and after that so much quicker. And slower than so many m/s it falls onto both of them and stays there, for it is too heavy to stand on one. */
const RESTS = 0.55, SETTLES = 1.1
/** How far the gap is from straight down as one sees it: what the ride says, but for the rest it takes there. */
function seenDown(down: number, v: number): number {
  const u = down / GAP, b = 2 * (1 - RESTS), c = RESTS - 1
  return Math.abs(u) >= 1 ? down : GAP * u * mix(u ** 6, RESTS + u * u * (b + u * u * c), ease(Math.abs(v) / SETTLES))
}
/** How far it has turned, as one sees it. */
export const turnSeen = (r: Wheel): number => {
  const less = r.body?.less, turn = r.turn - (less ?? 0), down = wrap(turn)
  // (As long as somebody sleeps in it and waddles along with it, it goes as he goes.)
  return r.whole || r.air || less !== undefined ? turn : turn - down + seenDown(down, r.v)
}

/** So much of its radius goes flat under it where it only rolls, more where all of it stands on one end, and more again when it comes down hard. Seconds until it is round again behind an end. */
const GIVES = { rolls: 0.022, end: 0.055, both: 0.04, lands: 0.1, back: 0.18 } as const
/** How much of its radius it gives under itself now. */
export function gives(s: State, r: Wheel): number {
  if (r.air || s.fall) return 0
  const down = wrap(turnSeen(r)), off = Math.abs(down), after = down * (Math.sign(r.v) || 1) > 0
  const soon = after ? clamp((Math.abs(r.v) / r.radius) * GIVES.back, 0.15, 1.2) : 0.12
  const on = r.whole ? 0 : 1 - ease((off - GAP) / soon), one = ease(off / (GAP * 0.45))
  const end = GIVES.both + (GIVES.end - GIVES.both) * one
  return GIVES.rolls + (end - GIVES.rolls) * on + GIVES.lands * clamp(poise(s).dent)
}

/** How high its axle is over the ground, in its radius: over its rim or its two ends. */
export const highSeen = (r: Wheel): number => (r.air || r.whole ? 1 : axle(null, wrap(turnSeen(r))))

/** The ground under it in its own numbers, for the card, which pushes up whatever would be below (draw/fit.ts): how high a point of it is over that is x a + y b + z c + d. */
export const groundIn = ({ o, x, y, z }: Frame, at: V3, up: V3): readonly [number, number, number, number] => {
  const on = (v: V3): number => v[0] * up[0] + v[1] * up[1] + v[2] * up[2]
  return [on(x), on(y), on(z), on(add(o, at, -1))]
}

/** A spot on which it stands: where on the ground, how long it is along his way, and how near the cheese is to it, 1: it touches. */
export interface Stand { at: V3; long: number; much: number }
/** On its round the one spot under its axle; over the gap its two ends, the one that carries it and the one that comes or has gone. */
export function standsOn(s: State, r: Wheel): Stand[] {
  const soft = gives(s, r), high = highSeen(r), down = wrap(turnSeen(r)), [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)], aside = edgeAt(r)
  // What is missing lies from down - GAP to down + GAP: on either side of that the nearest there is to straight down.
  return (r.whole ? [0] : [Math.min(0, down - GAP), Math.max(0, down + GAP)]).concat(r.whole ? [Math.PI] : []).map((a) => {
    const over = Math.max(0, high - Math.cos(a)) * r.radius, along = -Math.sin(a) * r.radius
    return { at: [r.at[0] + c * along + n * aside, r.at[1], r.at[2] - n * along + c * aside], long: (0.18 + 0.7 * Math.sqrt(2 * soft)) * r.radius + 0.5 * over, much: Math.exp(-over / 0.13) }
  })
}
/** Half as wide as that spot is: leaning it stands on one edge of itself. */
export const widthOf = (r: Wheel): number => (0.5 - 0.32 * clamp(Math.abs(r.lean) * 2.2)) * r.radius
