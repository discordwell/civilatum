import { turned, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Site, State } from '../../types'
import { at, into } from './bake'
import { STREET } from './ground'
import { clamp, dampen, wrap } from './sums'
import { SHED } from './town'

// The town's own eye. Between two rows of fronts the one from behind would stand in a wall or in a roof: this one keeps to the
// street, and follows him through a shed under its beam. It lives beside the state, like ride/eye.ts, and moves by the ticks.

interface Cam { tick: number; yaw: number; o: V3; aim: V3 }
const cams = new WeakMap<State, Cam>()

/** How far from the middle of the street a shed's lane is, and how far an eye may go to a side in it, and in the open street. */
const LANE = 5.1, IN = 1.7, NORTH = 7.4, SOUTH = -6.2
const END = SHED.long + 0.9

export function townEye(site: Site, porch: readonly [number, number]): void {
  const street = turned([porch[0], site.land(porch[0], porch[1]), porch[1]], STREET.yaw)
  /** Where the eye wants to be, and what it wants to look at, along the street and to its right. */
  const wants = (p: V3, yaw: number, fast: number): { o: V3; aim: V3 } => {
    const a = yaw - STREET.yaw
    const [dx, dz] = [Math.cos(a), -Math.sin(a)]
    const back = 10.4 + fast * 0.2
    let [x, y, z] = [p[0] - dx * back - dz * 2.4, 4, p[2] - dz * back + dx * 2.4]
    if (Math.abs(x) < END || (x < END && p[0] > END)) {
      // It stands in a shed, or looks out of one: under the beam.
      const lane = (p[2] > 0 ? 1 : -1) * LANE
      z = lane + clamp(z - lane, -IN, IN)
      y = 3.3
      x = Math.min(x, p[0] > END ? END - 0.8 : x)
    } else if (x > END && x < 29) z = clamp(z, SOUTH, NORTH)
    else if (x < -END && x > -18 && Math.abs(p[2]) > 1.6) {
      // Before a shed it comes in line with it.
      const lane = (p[2] > 0 ? 1 : -1) * LANE
      const free = IN + Math.max(0, -END - x) * 0.45 + Math.max(0, -END - 4 - p[0]) * 2
      z = lane + clamp(z - lane, -free, free)
    }
    const near = Math.hypot(x - p[0], z - p[2])
    // Close to a wall it goes up, and looks down on him.
    y += Math.max(0, 7 - near) * 0.45 * Number(Math.abs(x) > END)
    return { o: [x, p[1] + y, z], aim: [p[0] + dx * 2.6 - dz * 1.5, p[1] + 2.2, p[2] + dz * 2.6 + dx * 1.5] }
  }
  site.lens({
    id: 'trail.town', at: [-179, street.o[1] + 1.5, 91.5], half: [19.5, 5.5, 13.5], blend: 0.7,
    eye(s): Eye | null {
      const r = s.ride
      const me = s.fall ? s.fall.him.at : r.at
      const p = into(street, me)
      // Behind the fronts, in the yard of the bank, he has the common one.
      if (Math.abs(p[2]) > 9.4 && p[0] > END) return null
      let c = cams.get(s)
      const gone = c ? s.tick - c.tick : 0
      if (!c || gone < 0 || gone > 90) {
        const w = wants(p, r.yaw, Math.abs(r.v))
        cams.set(s, (c = { tick: s.tick, yaw: r.yaw, ...w }))
      }
      for (let i = Math.min(gone, 90); i > 0; i--) {
        // It turns with him when he goes somewhere, and not when he only wobbles.
        c.yaw += wrap(r.yaw - c.yaw) * (s.fall ? 0 : 0.012 + 0.035 * clamp(Math.abs(r.v) / 5))
        const w = wants(p, c.yaw, Math.abs(r.v))
        c.o = [dampen(c.o[0], w.o[0], 0.09), dampen(c.o[1], w.o[1], 0.09), dampen(c.o[2], w.o[2], 0.09)]
        c.aim = [dampen(c.aim[0], w.aim[0], 0.16), dampen(c.aim[1], w.aim[1], 0.12), dampen(c.aim[2], w.aim[2], 0.16)]
      }
      c.tick = s.tick
      return { at: at(street, c.o).o, aim: at(street, c.aim).o, up: [0, 1, 0], wide: 0.9 }
    },
  })
}
