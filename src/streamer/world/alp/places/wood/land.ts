import { hills, mix, rise } from '../../../land/noise'
import type { Paint, Road } from '../../../types'
import { AGARIC, ANTHILL, CLEARING, inLog, LOG, LOGBED, LOGWAY, TRUNKS } from './plan'

// The land of the wood: what is dug into the alp's own there, and heaped on it; and its paths.

const near = (x: number, z: number, [a, b]: readonly [number, number], r: number): number => 1 - rise(0, r, Math.hypot(x - a, z - b))
/** The way through the trunk hollows the ground out (`dish`), and the trunk does not go down with it: at both its mouths there had been a step of two thirds of a metre, and whoever held W stood before a dark pipe (2027-01-02). By so much, in metres, the earth in the middle of that way is higher there (some of it is lost between the corners of the land). */
const SILL = 1
export function land(x: number, z: number, y: number): number {
  // Every trunk stands on a hump of its own.
  for (const t of TRUNKS) if (Math.abs(x - t.x) < t.r * 4) y += 1.3 * near(x, z, [t.x, t.z], t.r * 3.4)
  y += hills(x / 11, z / 11, 81) * 0.5
  y += 1.1 * near(x, z, AGARIC, 6)
  const open = 1 - rise(CLEARING.r, CLEARING.r + 16, Math.hypot(x - CLEARING.x, (z - CLEARING.z) * 1.5))
  y = mix(y, CLEARING.y + hills(x / 14, z / 14, 82) * 0.35, open)
  // The bed of the log, and before it and behind it a hollow that leads in and out.
  const [ahead, aside] = inLog(x, z), u = ahead / LOGWAY.l
  if (u > -0.35 && u < 1.35 && aside < 13) y = mix(mix(LOGBED[0], LOGBED[1], u) + SILL * Math.max(0, 1 - (aside / 3.2) ** 2), y, Math.max(rise(LOG.out + 1.2, 12, aside), rise(0, 0.33, -u), rise(1, 1.33, u)))
  y += (ANTHILL.high * 0.22) * near(x, z, [ANTHILL.x, ANTHILL.z], ANTHILL.r * 1.5)
  return y
}
/** The way down: over the hill of sawdust, over the edge of the bank, between the roots, and into the log. */
export const DOWN: readonly (readonly [x: number, z: number])[] = [[-233.5, -287.9], [-238, -286.6], [-242.2, -283], [-244.8, -277], [-245, -269.5], [-243.4, -261.5], [-240.4, -252.5], [-236.4, -243], [-231.4, -232.5], [-225.4, -222], [-219, -211.5], [-215.6, -206.7]]
const needles: Paint = { floor: 'dirt', tint: [0.4, 0.27, 0.19] }
export const PATHS: readonly Road[] = [
  // Into the wood, past the fly agaric and the mouth of the log, under the roots where somebody is at home, and out again at the ants'.
  { id: 'wood.in', wide: 6.2, paint: needles,
    // At both its ends it runs beside the round for a while, and there it draws nobody in: whoever only holds W goes round.
    pull: (x, z) => +(x < -204 && z < -160),
    points: [[-153, -170.5], [-168, -170], [-184, -167.5], [-199, -171], [-212, -178.5], [-226, -183], [-240, -181], [-252, -176], [-261, -165], [-263, -151], [-259, -140]] },
  // The path to the wall runs up along the edge, in the sun. Here it forks, and this one leads to the wood cutter's.
  { id: 'wood.up', wide: 6, steep: 14, main: true, paint: needles, points: [[-111, -243], [-119, -254], [-131, -263.5], [-142, -274], [-151, -283.5], [-160.5, -287.8], [-171, -288]] },
  // And down again: over the edge of the bank, through the log, out into the light.
  { id: 'wood.ride', wide: 6.4, steep: 30, dish: 0.9, paint: needles, points: [...DOWN.slice(3, -1), LOG.from, LOG.to, [-188.5, -171], [-180, -162.5]] },
]
