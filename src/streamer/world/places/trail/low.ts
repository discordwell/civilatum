import { turned } from '../../../deadwatch/ending/mesh'
import { beginFall, say } from '../../ride'
import type { Actor, Site, State } from '../../types'
import { footbridge, footbridgeSolid } from './river'

// The footbridge hangs low over the river: on a log he fits under it when he crouches. If he does not, it takes him off his cheese, and
// the river carries both of them through below.

/** Its south end, and how it runs, north; its middle hangs `sag` lower, 1.9 m over the water. */
export const BRIDGE = { x: -236, z: 75.4, y: 3.05, long: 31.6, sag: 0.6 } as const
const WIDE = 1.05, THICK = 0.26
/** From the foot of the cheese to the top of his helmet, and so near before the bridge, coming down the river, he is at it. */
const TALL = 3.15, NEAR = WIDE + 0.55

/** Its underside where it crosses this z; null beside it. */
function under(z: number): number | null {
  const u = (BRIDGE.z - z) / BRIDGE.long
  return u < 0 || u > 1 ? null : BRIDGE.y - BRIDGE.sag * 4 * u * (1 - u) - THICK
}

const knocks: Actor<Record<string, never>> = {
  id: 'trail.low', at: [BRIDGE.x, 1, 54], wakes: 30,
  begin: () => ({}),
  step(_me, s, w) {
    const r = s.ride
    const before = r.at[0] - BRIDGE.x
    if (r.kind !== 'wheel' || s.fall || s.held || r.wet < 0.4 || r.crouch >= 0.5 || before < 0 || before > NEAR) return
    const low = under(r.at[2])
    if (low === null || r.at[1] > low - 1 || r.at[1] + TALL < low) return
    say(s, 'tonk', 3, [r.at[0], low, r.at[2]], 0.9)
    beginFall(w, s, 'bonk')
    // Under it he goes, and the way the river goes.
    const f = s.fall as State['fall']
    if (f) f.him.v = [-6, -3, -1.6]
  },
  draw() {},
}

export function low(site: Site): void {
  const f = turned([BRIDGE.x, BRIDGE.y, BRIDGE.z], Math.PI / 2)
  site.draw((s) => footbridge(s, f, BRIDGE.long, BRIDGE.sag), { seen: 500 })
  site.draw((s) => footbridgeSolid(s, f, BRIDGE.long, BRIDGE.sag), { solid: 'only', floor: 'wood' })
  site.actor(knocks)
}
