import { add, mix3, sub, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Eye, Site, State } from '../../../types'
import { chased, flockOf } from './flock'
import { EAST, GROUND, HATCH, HEAP, HOUSE, LADDER, SOUTH, WINDOW } from './plan'

// The eyes of the fright. Whoever is run after is seen from before or from the side, or one would not see by whom: his own eye is where they are.

/** In the middle of the bend before the ladder: it turns with him, he runs round it, and they after him. */
const PIVOT: V3 = [-154.2, GROUND + 3.2, 108.4]
/** Over the hatch, looking down the ladder. */
const ABOVE: V3 = [HATCH.x + 1.7, HOUSE.floor + 4.6, SOUTH - 4.4]
/** In the corner beside the window: the hatch is at the other end of the room, with the day behind it. */
const CORNER: V3 = [EAST - 2.6, HOUSE.floor + 3.4, 70.6]
/** Behind the straw: the window, and whoever looks out of it. */
const STRAW: V3 = [HEAP.x + 6.4, GROUND + 6.6, HEAP.z + 15.5]
/** Seconds one still sees the three of them in the window. */
const AFTER = 3.4

function eye(s: State, shape: number, own: Eye): Eye | null {
  const me = flockOf(s), r = s.ride, him: V3 = add(s.fall?.him.at ?? r.at, [0, s.fall ? 0.8 : 2.3, 0]), k = shape < 1 ? 1.5 : 1
  if (!me?.alarm) return null
  const from = (at: V3, aim: V3, wide: number, both = true): Eye => ({ ...own, at: add(aim, sub(at, aim), k), aim, up: [0, 1, 0], wide, both, near: 0 })
  if (me.ended) return me.ended.how === 'away' && s.tick - me.ended.tick < AFTER * 60 && him[0] > EAST ? from(STRAW, mix3(him, [EAST, WINDOW.sill + 3, WINDOW.z], 0.52), 0.9) : null
  if (!chased(s) || s.fall) return null
  const t = (s.tick - me.alarm) / 60, first = me.hens.find((h) => h.rank === 0)!, them: V3 = [first.x, first.y + 4.6, first.z], [x, y, z] = him
  // The first moment: he before us, and behind him three who have just lifted their heads.
  if (t < 1.15 && y < GROUND + 5) { const go = unit([Math.cos(r.yaw), 0, -Math.sin(r.yaw)]), far = unit(sub(them, him)), at = add(add(him, far, -6.2), [go[2] * -1.5, -1, go[0] * 1.5]); return from([at[0], Math.max(at[1], GROUND + 1.3), at[2]], add(him, far, 3), 0.92) }
  if (y > HOUSE.floor + 1 && z < SOUTH + 0.4 && x < EAST + 1) return from(CORNER, [x + 0.8, y - 0.1, z], 0.95)
  if (Math.abs(x - HATCH.x) < 4 && z < LADDER[0][2] - 6 && z > SOUTH && y > GROUND + 5) return from(ABOVE, mix3(him, them, 0.3), 0.86)
  if (z > SOUTH + 1.5 && x < -140) return from(PIVOT, mix3(him, [them[0], them[1] - 1.4, them[2]], 0.24), 1.02)
  if (x > EAST) return from(STRAW, mix3(him, [EAST, WINDOW.sill + 3, WINDOW.z], 0.4), 0.9)
  return null
}
export function film(site: Site): void {
  // The postcard: whoever stands still on the path sees what goes about behind the wire.
  site.lens({ id: 'hens.card', at: [-104, 27, 158], half: [7, 7, 7], blend: 1.6, idle: 0.8, eye: (s, shape, own) => (s.fall ? null : { ...own, at: [-95.2, 25.4, 166.2], aim: [-131.5, 29.6, 112], up: [0, 1, 0], wide: shape < 1 ? 0.95 : 0.6, both: true }) })
  site.lens({ id: 'hens.fright', at: [-136, 36, 98], half: [46, 24, 40], blend: 0.3, eye })
}
