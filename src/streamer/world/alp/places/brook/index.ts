import type { Paint, Place, Site } from '../../../types'
import { inPond, POND, POOL, RUN, SPRING } from '../../stream'
import { band, boards, mown, nothing, trodden, type Sown } from '../../flora/sown'
import { behind } from './behind'
import { bridges } from './bridges'
import { land, roads } from './land'
import { leaf } from './leaf'
import { life } from './life'
import { mill } from './mill'
import { plants } from './plants'
import { ride } from './ride'
import { rocks } from './rocks'
import { made } from './water'
import { BRIDGES, CHANNEL, MILL, onMill } from './works'

const N = Math.PI / 2

const [doorX, , doorZ] = onMill(-3.2, 0, -MILL.long - 3), doorstep = [doorX, doorZ] as const
/** One bank of it, so far beside the water: yellow from one of its points to another. -1: on the left as it flows, where the sun comes up. */
const bank = (side: -1 | 1, from: number, to: number, deep: number): Sown => band('buttercup', RUN.slice(from, to + 1).map((p, i, all) => {
  const a = all[Math.max(0, i - 1)]!, b = all[Math.min(all.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z), off = side * (p.wide + 1.5 + deep)
  return [p.x - ((b.z - a.z) / l) * off, p.z + ((b.x - a.x) / l) * off] as const
}), deep, 1.5, 3)
/** What grows of itself round it is worked out from the land (flora/grows.ts); here only where somebody goes, or has built. */
const flora: readonly Sown[] = [
  // Between path and water it is all yellow, up to the mill.
  bank(1, 10, 30, 7), bank(-1, 12, 34, 6), band('buttercup', [[224, 24], [214, 6], [208, -14], [202, -36], [194, -58]], 9.5, 1.5, 3), { at: [224, 4], size: 9, soft: 3, flowers: 0.15 },
  { ...nothing(MILL.at[0], MILL.at[2], MILL.deep + 0.6, MILL.long + 0.6), yaw: Math.PI / 4 }, { ...nothing(...doorstep, 6, 4), yaw: Math.PI / 4 }, mown(208, -32, 9, 24), { at: [0, 0], size: 5.5, along: [[199, -20], [193.5, -50], [190.5, -90]], grass: 0.6, thick: 1 }, { ...trodden(200, -44, 3), at: [231, -72], size: [6, 9] }, trodden(165, -231, 5), trodden(162, -173, 5),
  // In the water nothing grows, whatever is sown round about it.
  { ...nothing(POOL.x, POOL.z, POOL.r - 0.3), last: true }, ...[SPRING, RUN].map((way): Sown => ({ ...nothing(0, 0, 4.6), along: way.map(({ x, z }) => [x, z] as const), last: true })),
  nothing(POND.x, POND.z, POND.r + 0.6), { ...mown(POND.x - 9, POND.z + 3, 8, 7), damp: 1 },
  { at: [0, 0], size: 3, along: CHANNEL.slice(0, 6).map(([x, , z]) => [x, z] as const), grass: 0, thick: 0, damp: 1, flowers: 0, soft: 1 },
  ...BRIDGES.map(({ a, b, half }) => boards([[a[0], a[2]], [b[0], b[2]]], half)),
]

const mud: Paint = { floor: 'dirt', tint: [0.36, 0.3, 0.2] }
/** The bottom of the pond; all else is the land's own. */
const paint = (x: number, z: number): Paint | null => (inPond(x, z) < POND.r + 0.5 ? mud : null)

export const brook: Place = {
  id: 'brook', file: 'brook', x: 214, z: -90, rx: 66, rz: 170,
  runs: made, land, roads, flora, paint,
  *build(site: Site) {
    yield* rocks(site)
    yield* mill(site)
    yield* bridges(site)
    yield* plants(site)
    behind(site)
    ride(site)
    leaf(site)
    life(site)
    site.spot('gate', 196, -6, N)
    // Where wheel and fall stand beside each other.
    site.spot('view', 192.5, -14, N - 0.18)
    site.spot('pool', 154.4, -214, N)
    site.spot('fall', 158, -236, -0.5)
    site.spot('stones', 158, -172.4, 0)
    site.spot('trunk', 163.4, -163.4, 0.3)
    site.spot('bridge', 221, 4, 0)
    site.spot('frog.home', 265.6, -13.4, 2.6)
    site.spot('ledge', 164.4, -238.4, 0.9)
    site.spot('leaf', 196, -58, 0.2)
  },
}
