import { add, turned, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Lens, State } from '../../types'
import type { Flat } from './flat'
import { TOP } from './ground'
import { TOWN } from './plan'

/** Round the town, while the houses go down beside him: the eye stands outside and looks in over him, for from inside they are in the way. */
export const roundTown: Lens = {
  id: 'plate.town', at: [TOWN.x, TOP + 4, TOWN.z], half: [34, 8, 34], blend: 0.9, clear: true,
  eye(s: State): Eye | null {
    const r = s.ride
    const [dx, dz] = [r.at[0] - TOWN.x, r.at[2] - TOWN.z]
    const far = Math.hypot(dx, dz)
    // Only where the houses are, and only outside of them.
    const a = Math.atan2(-dz, -dx) * (180 / Math.PI) + 180
    if (s.fall || far < 21.5 || far > 32 || a < 28 || a > 220) return null
    const out: V3 = [dx / far, 0, dz / far]
    const f = turned(r.at, r.yaw)
    // And only for whoever rolls along them: whoever comes straight at one has his own eye.
    const along = -out[2] * f.x[0] + out[0] * f.x[2]
    if (Math.abs(along) < 0.6) return null
    const ahead = Math.sign(along)
    const way: V3 = [-out[2] * ahead, 0, out[0] * ahead]
    const at = add(add(add(r.at, out, 6.5), way, -10.5), [0, 1, 0], 5.4)
    return { at, aim: add(add(add(r.at, out, -2.6), way, 4), [0, 1, 0], 2.6), up: [0, 1, 0], wide: 0.92, on: [r.at[0], r.at[1] + 2, r.at[2]] }
  },
}

export const TALL = 'plate.tall'
/** TALL HOUSE goes down onto the bricks, and he has let go beside it: seen from the middle of the town, the mountain behind it. */
export const tallFalls: Lens = {
  id: TALL, at: [-46.5, TOP + 3, 239], half: [6.5, 4, 6], blend: 0.8, clear: true,
  eye(s: State): Eye | null {
    const house = s.cast[TALL] as Flat | undefined
    const falls = house?.is === 1 || (house?.is === 2 && s.tick - house.since < 75)
    const { at, yaw, v } = s.ride
    // Whoever goes on through keeps his own eye, and so does whoever rolls out of this picture before he stands: about v² / 4 metres on.
    if (!falls || s.fall || (s.input.drive && Math.abs(v) > 3.4) || at[0] + (Math.cos(yaw) * v * Math.abs(v)) / 4 > -41) return null
    return { at: [-40, TOP + 6, 251], aim: [-46, TOP + 4.5, 233], up: [0, 1, 0], wide: 0.85, on: [at[0], at[1] + 2, at[2]] }
  },
}
