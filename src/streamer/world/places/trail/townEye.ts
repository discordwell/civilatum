import { turned, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Site, State } from '../../types'
import { down, onStreet } from './ground'
import { clamp, dampen, wrap } from './sums'
import { SHED } from './town'

// The eye in the two sheds. From behind it would stand in a wall or in a roof: this one keeps to the lane, and follows him through under
// the beam. It lives beside the state, like ride/eye.ts, and moves by the ticks.

interface Cam { tick: number; yaw: number; o: V3; aim: V3 }
const cams = new WeakMap<State, Cam>()

/** How far from the middle of the street a shed's lane is, and how far an eye may go to a side in it, and in the open street. */
const LANE = 5.1, IN = 0.6, NORTH = 7.4, SOUTH = -6.2
const END = SHED.long + 0.9
/** From so far before the middle of the sheds to so far behind it: there the fort's gate stands. */
const FROM = -13, TO = 12.5

export function townEye(site: Site, porch: number): void {
  const o = down(porch), street = turned([o.x, site.land(o.x, o.z), o.z], o.yaw)
  /** Along the street from the middle of the sheds, up, and to its right; the street is as good as straight there. */
  const into = (p: V3): V3 => {
    const { u, v } = onStreet(p[0], p[2])
    return [u - porch, p[1] - street.o[1], -v]
  }
  const out = (p: V3): V3 => {
    const { x, z } = down(p[0] + porch, -p[2])
    return [x, p[1] + street.o[1], z]
  }
  /** Where the eye wants to be, and what it wants to look at. */
  const wants = (p: V3, yaw: number, fast: number): { o: V3; aim: V3 } => {
    const a = yaw - o.yaw, [dx, dz] = [Math.cos(a), -Math.sin(a)]
    // Low and near: "nearly a post: him bigger" (an art director, 2026-12-31).
    const back = 8.4 + fast * 0.2
    let [x, y, z] = [p[0] - dx * back - dz * 2.4, 2.1, p[2] - dz * back + dx * 2.4]
    if (Math.abs(x) < END || (x < END && p[0] > END)) {
      // It stands in a shed, or looks out of one: under the beam.
      const lane = (p[2] > 0 ? 1 : -1) * LANE
      z = lane + clamp(z - lane, -IN, IN)
      y = 2
      x = Math.min(x, p[0] > END ? END - 0.8 : x)
    } else z = clamp(z, SOUTH, NORTH)
    const near = Math.hypot(x - p[0], z - p[2])
    // Close to a wall it goes up, and looks down on him.
    y += Math.max(0, 7 - near) * 0.45 * Number(Math.abs(x) > END)
    return { o: [x, p[1] + y, z], aim: [p[0] + dx * 2.6 - dz * 1.5, p[1] + 2.2, p[2] + dz * 2.6 + dx * 1.5] }
  }
  const look = (s: State): Eye | null => {
    const r = s.ride
    const [x, high, z] = into(s.fall ? s.fall.him.at : r.at)
    // Whatever throws him up under a roof, the eye stays below the beam.
    const p: V3 = [x, s.fall || Math.abs(x) < END ? Math.min(high, 0.5) : high, z]
    // On the porch, beside the sheds and beyond the gate he has the common one.
    if (x < FROM || x > TO || Math.abs(z) > 8.4 || (Math.abs(x) < END && Math.abs(z) < 1.6)) return null
    // And coming the other way he has it as soon as he is out of the shed.
    if (Math.cos(r.yaw - o.yaw) < 0 && x < -END - 3) return null
    let c = cams.get(s)
    const gone = c ? s.tick - c.tick : 0
    if (!c || gone < 0 || gone > 90) cams.set(s, (c = { tick: s.tick, yaw: r.yaw, ...wants(p, r.yaw, Math.abs(r.v)) }))
    for (let i = Math.min(gone, 90); i > 0; i--) {
      // It turns with him when he goes somewhere, and not when he only wobbles.
      c.yaw += wrap(r.yaw - c.yaw) * (s.fall ? 0 : 0.012 + 0.035 * clamp(Math.abs(r.v) / 5))
      const w = wants(p, c.yaw, Math.abs(r.v))
      c.o = [dampen(c.o[0], w.o[0], 0.09), dampen(c.o[1], w.o[1], 0.09), dampen(c.o[2], w.o[2], 0.09)]
      c.aim = [dampen(c.aim[0], w.aim[0], 0.16), dampen(c.aim[1], w.aim[1], 0.12), dampen(c.aim[2], w.aim[2], 0.16)]
    }
    c.tick = s.tick
    return { at: out(c.o), aim: out(c.aim), up: [0, 1, 0], wide: 0.9 }
  }
  site.lens({ id: 'trail.town', at: [o.x, street.o[1] + 1.5, o.z], half: [15, 5.5, 14], blend: 0.7, clear: true, eye: look })
}
