import type { Paint, Place, Site } from '../../../types'
import { inPond, POND } from '../../stream'
import { ROUND } from '../../ways'
import { mown, nothing, trodden, type Sown } from '../../flora/sown'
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
import { CHANNEL, MILL } from './works'

const N = Math.PI / 2

/** What grows of itself round it is worked out from the land (flora/grows.ts); here only where somebody goes, or has built. */
const flora: readonly Sown[] = [
  { ...nothing(MILL.at[0], MILL.at[2], MILL.deep + 0.6, MILL.long + 0.6), yaw: Math.PI / 4 }, mown(208, -32, 9, 24), { at: [0, 0], size: 5.5, along: [[199, -20], [193.5, -50], [190.5, -90]], grass: 0.6, thick: 1, flowers: { daisy: 0.35, clover: 0.4 } }, { ...trodden(200, -44, 3), at: [231, -72], size: [6, 9] }, trodden(165, -231, 5), trodden(162, -173, 5),
  nothing(POND.x, POND.z, POND.r + 0.6), { ...mown(POND.x - 9, POND.z + 3, 8, 7), damp: 1 },
  // Where feet go it is dry, as near as the water is.
  ...[{ size: 4.6, along: ROUND.points.map((p) => [p[0], p[p.length - 1]!] as const).filter(([x, z], i) => i % 3 === 0 && x > 150 && z < 24 && z > -160) }, ...roads.map((r) => ({ size: 2.7, along: r.points.map((p) => [p[0], p[p.length - 1]!] as const) }))].map((path): Sown => ({ at: [0, 0], damp: 0.12, ...path })),
  { at: [0, 0], size: 2.2, along: CHANNEL.slice(0, 6).map(([x, , z]) => [x, z] as const), grass: 0.5, thick: 0.6, damp: 1, flowers: 0.2 },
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
