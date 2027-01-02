import { add, type Frame } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { edgeAt } from '../fx/gives'
import { bodyOf as poise } from '../ride/body'
import type { State, V3, Wheel } from '../types'

// What the cheese weighs as it rolls, for the eye alone and on the alp alone: the ride knows nothing of it. It is whole there and goes as round as it looks (MapDef.round); where it touches the ground it gives a little, and a hard landing leaves it flat below for a moment.

/** So much of its radius goes flat under it where it rolls, and more when it comes down hard. */
const GIVES = { rolls: 0.022, lands: 0.1 } as const
/** How much of its radius it gives under itself now. */
export const gives = (s: State, r: Wheel): number => (r.air || s.fall ? 0 : GIVES.rolls + GIVES.lands * clamp(poise(s).dent))

/** So far has it turned when the labels on its sides hang upright: their picture is laid on so that one sees the peeled stretch beside it (`facePos` in draw/alp/wheel.ts), and turned by nothing its tab is straight down. */
export const UPRIGHT = Math.atan2(0.932, 0.362)

/** The ground under it in its own numbers, for the card, which pushes up whatever would be below (draw/fit.ts): how high a point of it is over that is x a + y b + z c + d. */
export const groundIn = ({ o, x, y, z }: Frame, at: V3, up: V3): readonly [number, number, number, number] => {
  const on = (v: V3): number => v[0] * up[0] + v[1] * up[1] + v[2] * up[2]
  return [on(x), on(y), on(z), on(add(o, at, -1))]
}

/** The spot on which it stands: where on the ground, and how long it is along his way. */
export function standsOn(s: State, r: Wheel): { at: V3; long: number } {
  const aside = edgeAt(r)
  return { at: [r.at[0] + Math.sin(r.yaw) * aside, r.at[1], r.at[2] + Math.cos(r.yaw) * aside], long: (0.18 + 0.7 * Math.sqrt(2 * gives(s, r))) * r.radius }
}
/** Half as wide as that spot is: leaning it stands on one edge of itself. */
export const widthOf = (r: Wheel): number => (0.5 - 0.32 * clamp(Math.abs(r.lean) * 2.2)) * r.radius
