import type { Place, Site } from '../../../types'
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
  { ...nothing(MILL.at[0], MILL.at[2], MILL.deep + 0.6, MILL.long + 0.6), yaw: Math.PI / 4 }, mown(203, -30, 13, 26), { ...trodden(200, -44, 3), at: [231, -72], size: [6, 9] }, trodden(166, -231, 6), trodden(160, -173, 6),
  { at: [0, 0], size: 2.2, along: CHANNEL.slice(0, 6).map(([x, , z]) => [x, z] as const), grass: 0.5, thick: 0.6, damp: 1, flowers: 0.2 },
]

export const brook: Place = {
  id: 'brook', file: 'brook', x: 214, z: -90, rx: 66, rz: 170,
  runs: made, land, roads, flora,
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
    site.spot('view', 196, -6, N)
    site.spot('pool', 154.4, -214, N)
    site.spot('fall', 158, -236, -0.5)
    site.spot('stones', 158, -172.4, 0)
    site.spot('trunk', 166, -135.6, 0)
    site.spot('bridge', 221, 4, 0)
    site.spot('frog.home', 265.6, -13.4, 2.6)
    site.spot('ledge', 164.4, -238.4, 0.9)
    site.spot('leaf', 196, -58, 0.2)
  },
}
