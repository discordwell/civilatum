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
/** The place's folder (places/ring) stands so far before the middle of the sheds. */
const FOLDER = -7.4, DOORWAY = 2.6

export function townEye(site: Site, porch: readonly [number, number]): void {
  const street = turned([porch[0], site.land(porch[0], porch[1]), porch[1]], STREET.yaw)
  /** Where the eye wants to be, and what it wants to look at, along the street and to its right. */
  const wants = (p: V3, yaw: number, fast: number, out: boolean): { o: V3; aim: V3 } => {
    const a = yaw - STREET.yaw
    const [dx, dz] = [Math.cos(a), -Math.sin(a)]
    const back = 10.4 + fast * 0.2
    let [x, y, z] = [p[0] - dx * back - dz * 2.4, 4, p[2] - dz * back + dx * 2.4]
    // He has gone out before the folder, round its end: it looks after him from the mouth of the shed.
    if (out) x = Math.max(x, 1 - END)
    if (Math.abs(x) < END || (x < END && p[0] > END)) {
      // It stands in a shed, or looks out of one: under the beam.
      const lane = (p[2] > 0 ? 1 : -1) * LANE
      z = lane + clamp(z - lane, -IN, IN)
      y = 3.3
      x = Math.min(x, p[0] > END ? END - 0.8 : x)
    } else if (x > END && x < 29) z = clamp(z, SOUTH, NORTH)
    else if (x < -END) {
      // It follows him through the folder's door, and when he is well inside a shed it comes in after him.
      if (p[0] > -1) x = Math.max(x, FOLDER + 1.1)
      const lane = (p[2] > 0 ? 1 : -1) * LANE
      z = x > FOLDER + 1 ? lane + clamp(z - lane, -IN, IN) : clamp(z, -DOORWAY, DOORWAY)
    }
    const near = Math.hypot(x - p[0], z - p[2])
    // Close to a wall it goes up, and looks down on him.
    y += Math.max(0, 7 - near) * 0.45 * Number(Math.abs(x) > END)
    return { o: [x, p[1] + y, z], aim: [p[0] + dx * 2.6 - dz * 1.5, p[1] + 2.2, p[2] + dz * 2.6 + dx * 1.5] }
  }
  const look = (s: State, out: boolean): Eye | null => {
    const r = s.ride
    const [x, high, z] = into(street, s.fall ? s.fall.him.at : r.at)
    // Whatever throws him up under a roof, the eye stays below the beam.
    const p: V3 = [x, s.fall || Math.abs(x) < END ? Math.min(high, 0.5) : high, z]
    const way = Math.cos(r.yaw - STREET.yaw)
    if (out) {
      if (p[0] > -END || p[0] < FOLDER * 2 || Math.abs(p[2]) < 2 || way > 0.3) return null
    } else {
      // Going out before the sheds, on the porch and behind the fronts he has the common one.
      const comes = p[0] < -END && Math.abs(p[2]) < 6 && way > 0.3
      if (!comes && (p[0] < -END || (p[0] < END && Math.abs(p[2]) < 1.6) || Math.abs(p[2]) > 9.4)) return null
    }
    let c = cams.get(s)
    const gone = c ? s.tick - c.tick : 0
    if (!c || gone < 0 || gone > 90) {
      if (out) return null
      const w = wants(p, r.yaw, Math.abs(r.v), out)
      cams.set(s, (c = { tick: s.tick, yaw: r.yaw, ...w }))
    }
    for (let i = Math.min(gone, 90); i > 0; i--) {
      // It turns with him when he goes somewhere, and not when he only wobbles.
      c.yaw += wrap(r.yaw - c.yaw) * (s.fall ? 0 : 0.012 + 0.035 * clamp(Math.abs(r.v) / 5))
      const w = wants(p, c.yaw, Math.abs(r.v), out)
      // From before the folder into the shed it cuts: on the way through the door the side of it would fill the picture.
      if (c.o[0] < FOLDER + 1 && w.o[0] > FOLDER + 1) Object.assign(c, w)
      c.o = [dampen(c.o[0], w.o[0], 0.09), dampen(c.o[1], w.o[1], 0.09), dampen(c.o[2], w.o[2], 0.09)]
      c.aim = [dampen(c.aim[0], w.aim[0], 0.16), dampen(c.aim[1], w.aim[1], 0.12), dampen(c.aim[2], w.aim[2], 0.16)]
    }
    c.tick = s.tick
    return { at: at(street, c.o).o, aim: at(street, c.aim).o, up: [0, 1, 0], wide: 0.9 }
  }
  const box = { at: [-177.5, street.o[1] + 1.5, 91] as V3, half: [21.5, 5.5, 14] as V3 }
  site.lens({ id: 'trail.town', ...box, blend: 0.7, clear: true, eye: (s) => look(s, false) })
  site.lens({ id: 'trail.out', at: [-158, box.at[1], 86], half: [12, 5.5, 14], blend: 0.4, clear: true, eye: (s) => look(s, true) })
}
