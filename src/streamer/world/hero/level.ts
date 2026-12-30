import { cross, dot, unit, WORLD } from '../../deadwatch/ending/mesh'
import type { Pose } from '../../roll/pose'
import type { Frame, V3 } from '../types'
import { local } from '../../roll/head'
import { bodyOf } from '../../roll/mouse'

/**
 * Whatever goes on under it, his head stays level: `turn`, `cock` and `nod` are meant over the road, and here they become what his neck has to do on a chest that leans, on a
 * cheese that leans. A little of the lean (`gives`) he goes along with. `road` stands upright, `foot` is what he stands on.
 */
export function levels(p: Pose, road: Frame, foot: Frame, gives = 0.2) {
  const lean = Math.atan2(dot(cross(unit(road.y), unit(foot.y)), unit(road.x)), dot(unit(road.y), unit(foot.y)))
  const wants = local(local(road, WORLD.o, 0, lean * gives), WORLD.o, p.yaw + p.turn, p.cock, p.nod + p.roll)
  const chest = bodyOf(foot, { ...p, up: 0, fore: 0, coil: 0 })
  const into = (v: V3): V3 => [dot(v, unit(chest.x)), dot(v, unit(chest.y)), dot(v, unit(chest.z))]
  const [x, y, z] = [into(unit(wants.x)), into(unit(wants.y)), into(unit(wants.z))]
  p.turn = Math.atan2(z[0], z[2])
  p.cock = Math.asin(Math.max(-1, Math.min(1, -z[1])))
  p.nod = Math.atan2(x[1], y[1])
}
