import { clamp } from '../../../../deadwatch/ending/mesh'
import { rise } from '../../../land/noise'
import { DT } from '../../../ride/tuning'
import type { Eye, Site, State, V3, Wheel } from '../../../types'
import { BALCONY, BARREL, DECK, HOIST, LANES, laneOn, laneUp, PILE, ROOF, roofAt, WEDGE } from './plan'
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
      return { ...own, at: mix(own.at, [x - 5.4, Math.max(y + 7.2, 95.6), z - (narrow ? 14 : 11.5)], u), aim: mix(own.aim, [x + 1.4, y + 1.4, z + 15], u), wide: own.wide + ((narrow ? 1.15 : 1.02) - own.wide) * u, both: true }
    },
  })
}
/** Before the barrel, over its rim: behind it stand the corner of the house and the gutter he has come out of. */
const before = (narrow: boolean): Look => ({ at: [BARREL.x - 5.6, BARREL.rim + 6.4, BARREL.z + (narrow ? 19 : 14.5)], aim: [BARREL.x + 0.3, BARREL.rim + 1.2, BARREL.z], wide: 0.66 })
interface Look { at: V3; aim: V3; wide: number; up?: V3 }
const over = (a: Look, b: Look, u: number): Look => ({ at: mix(a.at, b.at, u), aim: mix(a.aim, b.aim, u), wide: a.wide + (b.wide - a.wide) * u, up: mix(a.up ?? [0, 1, 0], b.up ?? [0, 1, 0], u) })
/** One eye for all of it, for from one to the next it would come too late: low behind him down the shingles, a hand over the water in the gutter, over his shoulder down into the barrel as he falls, and while he is under it goes round to where he comes up. */
function chase(site: Site): void {
  /** As he runs in the gutter, a hand over the water. */
  const behind = (r: Wheel): Look => {
    const [x, y, z] = r.at, [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], fast = clamp(Math.abs(r.v) / 15), wet = rise(-14, 0, z), back = 7.6 - 1.2 * wet, ex = x - c * back, ez = z - n * back, lies = 0.16 * r.lean
    return { at: [ex, Math.max(y + 4.2, (ex < 7 ? DECK.y : roofAt(ex) + ROOF.lies) + 2.6) * (1 - wet) + (y + 2.7) * wet, ez], aim: [x + c * 6, y + 0.7 + wet, z + n * 6], wide: 1 + 0.26 * fast, up: [n * lies, 1, -c * lies] }
  }
  const falls = (r: Wheel): Look => ({ at: [r.at[0] + 0.9, r.at[1] + 6.2, r.at[2] - 5.4], aim: [r.at[0], r.at[1] - 4, r.at[2] + 3], wide: 1.12 })
  site.lens({
    id: 'hut.chase', at: [34, 62, 14], half: [36, 42, 80], blend: 0.6,
    eye(s: State, shape, own): Eye | null {
      const r = s.ride
      if (r.kind !== 'wheel') return null
      const run = s.cast['hut.way-down'] as { out: number } | undefined, tub = s.cast['hut.barrel'] as { since: number } | undefined
      let it: Look | null = null
      if (s.rail?.id === RAIL) it = behind(r)
      else if (s.held === 'hut.barrel' && tub?.since) it = over(falls({ ...r, at: [BARREL.x, BARREL.water, BARREL.z] }), before(shape < 1), rise(0.05, 0.85, (s.tick - tub.since) * DT))
      else if (run?.out && r.air && !s.fall) it = over(behind(r), falls(r), rise(0, 0.7, (s.tick - run.out) * DT))
      return it && { ...own, at: it.at, aim: it.aim, wide: it.wide, up: it.up ?? [0, 1, 0], both: true }
    },
  })
}
/** On the balcony the eye stays on the balcony, behind him and never in the wall or under the boards: left to itself it had stood outside and looked at him through them. */
function along(site: Site): void {
  site.lens({
    id: 'hut.along', at: [0, BALCONY.y + 4, 52.6], half: [BALCONY.x + 0.2, 4.6, 5], blend: 0.7,
    eye(s, _shape, own): Eye | null {
      const r = s.ride, [x, y, z] = r.at
      if (r.kind !== 'wheel' || s.rail || s.held || y > BALCONY.y + 3) return null
      const c = Math.cos(r.yaw), n = Math.sin(r.yaw), ex = clamp(x - c * 6.3, -40, 39.6), ez = clamp(z + n * 4.6, 49.9, 55.9), near = Math.hypot(ex - x, ez - z)
      return { ...own, at: [ex, y + 2.5 + Math.max(0, 4.8 - near) * 1.25, ez], aim: [x + c * 3.2, y + 1.9, z - n * 2], wide: 1.06 }
    },
  })
}
/** Up with the tray, from the west: behind him the sun and the clouds, and beside him the house goes by. From the south the washing of the yard had hung before him. */
function rides(site: Site): void {
  site.lens({
    id: 'hut.rides', at: [HOIST.x, 47, HOIST.z], half: [7, 28, 6], blend: 0.9,
    eye(s, shape, own): Eye | null {
      const on = s.rail
      if (!on || !on.id.startsWith('hut.hoist') || s.ride.at[2] < HOIST.z - 2.4) return null
      const [x, y, z] = s.ride.at, narrow = shape < 1
      return { ...own, at: [x - 7.7, y + 3, z + 1.7], aim: [x + 0.6, y + 1.9, z - 0.3], wide: narrow ? 1.2 : 0.94, both: true }
    },
  })
}
/** In the wood the eye goes in the lane itself, behind him and well over his head, and looks down onto the lit steps: farther out the pole at its side had been before him, and as low as he is the ends of the logs and the stones fill the picture from both sides, and nobody knows where he is (a stranger, 2027-01-02). */
function inWood(site: Site): void {
  const { wall, out, nest, turn, from } = LANES, mid = (wall + out) / 2
  site.lens({
    id: 'hut.wood', at: [mid, 36, (PILE.north + from) / 2], half: [3.4, 14, (from - PILE.north) / 2 + 1], blend: 0.7,
    eye(s, _shape, own): Eye | null {
      const r = s.ride, [x, y, z] = r.at
      if (r.kind !== 'wheel' || s.fall || s.held) return null
      // Which of the two he is in; at the nest they are one.
      const upper = Math.abs(y - laneOn(z)) < Math.abs(y - laneUp(z)) && z > turn, lane = z < turn + 2 ? clamp(x, out, wall) : upper ? out : wall, floor = (at: number): number => (at < turn ? nest : upper ? laneOn(at) : laneUp(at))
      const go = Math.sin(r.yaw) >= 0 ? -1 : 1, ez = clamp(z - go * 6.2, PILE.north + 2.6, from - 0.6), near = Math.abs(ez - z)
      // Where the two are one it stands in the middle, or the nearest stone is half of the picture.
      const ex = lane + (mid - lane) * (ez < turn ? 0.6 : -0.1)
      return { ...own, at: [ex, Math.max(floor(ez), y - 1.6) + 5.6 + Math.max(0, 5 - near) * 0.4, ez], aim: [x * 0.7 + lane * 0.3, y + 1.7, z + go * 1.6], wide: 0.92 }
    },
  })
}
export function lenses(site: Site): void {
  postcard(site)
  chase(site)
  along(site)
  rides(site)
  inWood(site)
}
