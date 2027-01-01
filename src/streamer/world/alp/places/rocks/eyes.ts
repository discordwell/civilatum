import { add, mix3, mul, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { rise } from '../../../land/noise'
import { lineOf, onLine } from '../../../ride/rails'
import type { Eye, Rail, Site, State } from '../../../types'
import { byTheDeck, WIRE } from './cable'
import { CAIRN } from './cairn'
import { NEEDLE } from './needle'
import { LEAPS, LANDS } from './sledge'

// From where one looks among the rocks: round the cairn with him, after the sledge and once from below it, and on the wire so that one sees the clouds go by between his feet. At a bell the game has the picture (games/alp/struck.ts).

const near = (at: V3, aim: V3, wide: number, more: Partial<Eye> = {}): Eye => ({ at, aim, up: [0, 1, 0], wide, ...more }) as Eye
/** On a rail: where he is, which way it goes there, and what is level to its right. */
function going(r: Rail, s: State): { p: V3; go: V3; right: V3 } {
  const l = lineOf(r), at = onLine(l, s.rail!.along), go = s.rail!.back ? mul(at.go, -1) : at.go, k = Math.hypot(go[0], go[2]) || 1
  return { p: s.ride.at, go: [go[0] / k, go[1] / k, go[2] / k], right: [-go[2] / k, 0, go[0] / k] }
}
export function eyes(site: Site, sledge: Rail): void {
  site.lens({
    id: 'rocks.cairn', at: [CAIRN.x, CAIRN.y + 7, CAIRN.z], half: [8.6, 8, 8.6], blend: 1.1, clear: true,
    eye(s) {
      if (s.fall || s.ride.kind !== 'wheel') return null
      const [x, y, z] = s.ride.at, up = y - CAIRN.y
      if (up < 1.1) return null
      // Outside of him and a little behind: the stones on one side, and on the other nothing.
      const d = unit([x - CAIRN.x, 0, z - CAIRN.z]), go: V3 = [-d[2], 0, d[0]]
      return near(add(add([x, y + 3.1, z], d, 6.4), go, -5.2), [x + go[0] * 1.6 - d[0] * 0.4, y + 2.5 + 0.05 * up, z + go[2] * 1.6 - d[2] * 0.4], 0.86)
    },
  })
  const under: V3 = [116.5, site.land(116.5, -244.5) + 2.4, -244.5]
  site.lens({
    id: 'rocks.sledge', at: [145, 100, -280], half: [70, 60, 90], blend: 0.8,
    eye(s) {
      if (s.rail?.id !== sledge.id) return null
      const { p, go, right } = going(sledge, s), at = s.rail.along, chase = near(add(add(add(p, go, -10.4), [0, 1, 0], 4.4 + Math.max(0, -go[1]) * 5), right, 3.8), add(add(p, go, 5), [0, 1, 0], 1.6 + go[1] * 5), 0.9)
      // Over the marmots: from down there, among them.
      const u = rise(LEAPS - 25, LEAPS - 12, at) * (1 - rise(LANDS - 6, LANDS + 9, at))
      if (!u) return chase
      const below = near(under, add(p, [0, 1, 0], 1.2), 0.98)
      return near(mix3(chase.at, below.at, u), mix3(chase.aim, below.aim, u), 0.9 + 0.08 * u, { both: true })
    },
  })
  // Where the path ends: the frame, dark; the wire, a line of light; and out there, small, where it goes to.
  const end = byTheDeck(-7, 0, 2)
  site.lens({
    id: 'rocks.postcard', at: end, half: [8.5, 6, 9], blend: 1.3, clear: true,
    eye(s, shape) {
      if (s.fall || s.rail || s.ride.kind !== 'wheel' || Math.cos(s.ride.yaw) * 0.894 - Math.sin(s.ride.yaw) * 0.447 < 0.1) return null
      // Always on the line on which the chapel stands between the left post and the crate; he comes into it from the right.
      const [x, y, z] = s.ride.at, go: V3 = [0.894, 0, 0.447], right: V3 = [-0.447, 0, 0.894], o = byTheDeck(0, 0, 0), side = (x - o[0]) * right[0] + (z - o[2]) * right[2], wide = Math.min(1, shape / 1.5), left = Math.max(-7.5, -4.5 * wide - side)
      return near(add(add([x, y + 3.6, z], go, -8.8), right, left), add(add([x, y + 2.9, z], go, 12), right, left + 2.1 * wide), 0.88)
    },
  })
  site.lens({
    id: 'rocks.wire', at: [310, 90, -218], half: [52, 30, 34], blend: 1.2,
    eye(s) {
      if (s.rail?.id !== WIRE.id && s.held !== 'rocks.tail') return null
      const l = lineOf(WIRE), back = s.rail ? s.rail.back : Math.cos(s.ride.yaw) < 0, along = (s.rail?.along ?? 0) / l.long, go: V3 = unit([NEEDLE.x - 256, 0, NEEDLE.z + 246]), k = back ? -1 : 1, f = mul(go, k), right: V3 = [-f[2], 0, f[0]], p = s.ride.at
      // From above in the middle of it, where there is nothing under him at all.
      const mid = s.rail ? Math.sin(Math.PI * along) : 1
      return near(add(add(add(p, f, -7.4 + 1.4 * mid), [0, 1, 0], 4 + 2.3 * mid), right, 3.4), add(add(p, f, 3.2 - 1.6 * mid), [0, 1, 0], 1.5 - 1.3 * mid), 0.92)
    },
  })
}
