import { add, turned, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Lens, State } from '../../types'
import { TOP } from './ground'
import { TOWN } from './plan'

/** Round the town, while the houses go down beside him: the eye stands outside and looks in over him, for from inside they are in the way. */
export const roundTown: Lens = {
  id: 'plate.town', at: [TOWN.x, TOP + 4, TOWN.z], half: [34, 8, 34], blend: 0.9,
  eye(s: State): Eye | null {
    const r = s.ride
    const [dx, dz] = [r.at[0] - TOWN.x, r.at[2] - TOWN.z]
    const far = Math.hypot(dx, dz)
    // Only where the houses are, and only outside of them.
    const a = Math.atan2(dz, dx) * (180 / Math.PI)
    if (s.fall || far < 21.5 || far > 32 || a > -100 && a < 28 || a < -140 && a > -100) return null
    const out: V3 = [dx / far, 0, dz / far]
    const f = turned(r.at, r.yaw)
    const ahead = Math.sign(-out[2] * f.x[0] + out[0] * f.x[2]) || 1
    const way: V3 = [-out[2] * ahead, 0, out[0] * ahead]
    const at = add(add(add(r.at, out, 6.5), way, -10.5), [0, 1, 0], 5.4)
    return { at, aim: add(add(add(r.at, out, -2.6), way, 4), [0, 1, 0], 2.6), up: [0, 1, 0], wide: 0.92, on: [r.at[0], r.at[1] + 2, r.at[2]] }
  },
}
