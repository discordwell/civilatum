import { clamp } from '../../../../deadwatch/ending/mesh'
import { rise } from '../../../land/noise'
import type { Eye, Site, State, V3 } from '../../../types'
import { BARREL, DECK, PLANK, WEDGE } from './plan'
import { RAIL } from './run'

// From where one looks at it, where his own eye would see less: over the head of the wedge the roof lies there like a hill, down the run one flies behind him, and in the wood the eye keeps close.

const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
/** The postcard: whoever comes over the head of the wedge on his way to the roof is seen from above and behind, and before him all of it. */
function postcard(site: Site): void {
  const from = WEDGE.head - 22, to = DECK.north + 1
  site.lens({
    id: 'hut.postcard', at: [0, 88, (from + to) / 2], half: [10, 13, (to - from) / 2], blend: 1.5,
    eye(s, shape, own): Eye | null {
      const [x, y, z] = s.ride.at, r = s.ride
      if (r.kind !== 'wheel' || Math.sin(r.yaw) > -0.35 || s.fall || s.hang) return null
      const narrow = shape < 1, u = rise(from, from + 14, z) * (1 - rise(to - 9, to, z))
      return { ...own, at: mix(own.at, [x - 3.2, Math.max(y + 7.6, 96), z - (narrow ? 15 : 12.5)], u), aim: mix(own.aim, [x + 1.6, y + 1.2, z + 15], u), wide: own.wide + ((narrow ? 1.15 : 1.02) - own.wide) * u, both: true }
    },
  })
  void PLANK
}
/** Down the shingles low behind him, and wider the faster he is; in the gutter a hand over the water; out of its end the eye stays up there for a moment and looks after him. */
function chase(site: Site): void {
  site.lens({
    id: 'hut.chase', at: [30, 72, 4], half: [34, 22, 62], blend: 0.6,
    eye(s: State, _shape, own): Eye | null {
      const r = s.ride
      if (s.rail?.id !== RAIL || r.kind !== 'wheel') return null
      const [x, y, z] = r.at, [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], fast = clamp(Math.abs(r.v) / 15), wet = z > -6
      const back = wet ? 6.6 : 7.4, up = wet ? 2.7 : 4.1, side = wet ? 0 : 1.6
      return { ...own, at: [x - c * back - n * side, y + up, z - n * back + c * side], aim: [x + c * 6, y + (wet ? 1.7 : 0.9), z + n * 6], wide: 1 + 0.24 * fast, up: [-0.12 * r.lean * n, 1, 0.12 * r.lean * c] }
    },
  })
  void BARREL
}
export function lenses(site: Site): void {
  postcard(site)
  chase(site)
}
