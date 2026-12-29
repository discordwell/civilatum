import { add, box, turned, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Prop, type Site } from '../../types'
import { POND } from './land'

// The jetty across the pond, a short cut for the brave. Its planks are things of their own: in the race each car costs it one,
// on the island each falls once the wheel has left it.

const FROM: V3 = [288.6, 5.95, 158.4]
const TO: V3 = [261.2, 4.45, 112.6]
export const JETTY = { from: FROM, to: TO, long: Math.hypot(TO[0] - FROM[0], TO[2] - FROM[2]), yaw: Math.atan2(FROM[2] - TO[2], TO[0] - FROM[0]), step: 1.24 } as const
export const PLANKS = Math.floor(JETTY.long / JETTY.step)
/** The middle of the top of plank `i`, from the road by the sea. */
export const plankAt = (i: number): V3 => {
  const u = (i + 0.5) / PLANKS
  return [FROM[0] + (TO[0] - FROM[0]) * u, FROM[1] + (TO[1] - FROM[1]) * u, FROM[2] + (TO[2] - FROM[2]) * u]
}
const WOOD: readonly RGB[] = [[0.86, 0.58, 0.32], [0.92, 0.66, 0.38], [0.8, 0.52, 0.28]]
/** One plank, `half` its length: 2 for cars, 1 for the cheese. Its top is at the origin. */
export const plank = (half: number, i = 0): Prop => ({
  id: `rally.plank.${half}.${i % 3}`, floor: 'wood',
  draw: (s) => box(s, turned([0, -0.09, 0], 0), [JETTY.step / 2 - 0.035, 0.09, half + (i % 3) * 0.05], WOOD[i % 3], STUFF.wood),
})

/** What stays: posts in the water, two beams along it. */
export function buildJetty(site: Site, half: number): void {
  const { yaw } = JETTY
  const right: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
  site.draw((s) => {
    const n = 12
    for (const side of [-1, 1]) for (let i = 0; i <= n; i++) {
      const mid = add(plankAt(((PLANKS - 1) * i) / n), right, side * (half - 0.25))
      const low = Math.min(site.land(mid[0], mid[2]), POND.y) - 1
      if (i % 2 === 0) box(s, turned([mid[0], (mid[1] - 0.2 + low) / 2, mid[2]], yaw + i), [0.17, (mid[1] - 0.2 - low) / 2, 0.17], [0.5, 0.3, 0.22], STUFF.wood)
      if (i === n) continue
      const next = add(plankAt(((PLANKS - 1) * (i + 1)) / n), right, side * (half - 0.25))
      const long = Math.hypot(next[0] - mid[0], next[1] - mid[1], next[2] - mid[2])
      box(s, turned([(mid[0] + next[0]) / 2, (mid[1] + next[1]) / 2 - 0.3, (mid[2] + next[2]) / 2], yaw, 0, Math.asin((next[1] - mid[1]) / long)), [long / 2, 0.12, 0.09], [0.56, 0.32, 0.22], STUFF.wood)
    }
  }, { seen: 260 })
}
