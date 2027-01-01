import { add, mix3, mul, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { rise } from '../../../land/noise'
import { lineOf, onLine } from '../../../ride/rails'
import type { Eye, Rail, Site, State } from '../../../types'
import { byTheDeck, WIRE } from './cable'
import { CAIRN } from './cairn'
import { HOMES, type MarmotsMe } from './marmots'
import { NEEDLE } from './needle'
import { LEAPS, LANDS } from './sledge'

// From where one looks among the rocks: round the cairn with him, after the sledge and through the air beside it, and on the wire so that one sees the clouds go by between his feet. At a bell the game has the picture (games/alp/struck.ts).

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
  site.lens({
    id: 'rocks.sledge', at: [145, 100, -280], half: [70, 60, 90], blend: 0.8,
    eye(s) {
      if (s.rail?.id !== sledge.id) return null
      const { p, go, right } = going(sledge, s), at = s.rail.along, chase = near(add(add(add(p, go, -10.4), [0, 1, 0], 4.4 + Math.max(0, -go[1]) * 5), right, 3.8), add(add(p, go, 5), [0, 1, 0], 1.6 + go[1] * 5), 0.9)
      // Over the marmots it flies beside him, a little lower than he is: they duck under him, and behind him is the morning.
      const u = rise(LEAPS - 22, LEAPS - 9, at) * (1 - rise(LANDS - 3, LANDS + 14, at))
      if (!u) return chase
      const o = add(add(p, right, 12.5), go, 1.5), beside = near([o[0], Math.max(p[1] - 1.6, site.land(o[0], o[2]) + 1.8), o[2]], add(add(p, go, 1.2), [0, 1, 0], 0.7), 0.94)
      return near(mix3(chase.at, beside.at, u), mix3(chase.aim, beside.aim, u), 0.9 + 0.04 * u, { both: true })
    },
  })
  // Whoever waits has one behind him, and does not know it: one sees both, he with his back to it.
  site.lens({
    id: 'rocks.behind', at: [105, 98, -266], half: [34, 14, 30], blend: 1.1,
    eye(s) {
      const me = s.cast['rocks.marmots'] as MarmotsMe | undefined, i = me?.behind ?? -1
      if (!me || i < 0 || me.up[i]! < 0.06 || Math.abs(s.ride.v) > 2 || s.fall || s.rail || s.ride.kind !== 'wheel') return null
      const [x, z, size] = HOMES[i]!, p = s.ride.at, d = unit([p[0] - x, 0, p[2] - z]), side: V3 = [-d[2], 0, d[0]], home: V3 = [x, site.land(x, z), z]
      return near(add(add([p[0], p[1] + 3.2, p[2]], d, 7.5), side, 2.6), mix3([p[0], p[1] + 2.4, p[2]], add(home, [0, 1, 0], 5 * size), 0.4), 0.92, { both: true, also: add(home, [0, 1, 0], 6 * size) })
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
      return near(add(add([x, y + 5.9, z], go, -9.4), right, left), add(add([x, y + 2.3, z], go, 12), right, left + 2.1 * wide), 0.86)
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
