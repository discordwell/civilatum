import type { Place } from '../../../types'
import { drift, high, mown, one } from '../../flora/sown'
import { only } from '../yard/only'
import { lie } from './land'
import { rest } from './rests'
import { mouths } from '../../../isle/mouth'
import { ROOT, stands } from './things'

// Where the alp ends: a bench for people who look, a rail over the abyss, a wayside cross. .drafts/streamer/units/finished/yard.md

const S = -Math.PI / 2
export const edge: Place = {
  id: 'edge', file: 'edge', x: -10, z: 172, rx: 88, rz: 72,
  land: lie,
  // Up here the wind keeps it short; what likes to look down grows at the rim.
  flora: [
    { ...mown(-14, 206, 66, 27), damp: 0.4, flowers: only({ daisy: 0.16, clover: 0.12, dandelion: 0.05, clock: 0.05, bellflower: 0.05, aster: 0.08 }) },
    // On the first way anybody takes, straight on out of the door: he rolls into one, and it flies before the sun.
    one('clock', -4.8, 112), one('clock', -2.6, 129.5), one('clock', 9.6, 153.5),
    { ...high(-24, 168, [13, 17], 7), soft: 5 }, { ...high(38, 172, [15, 18], 6.5), soft: 5 },
    drift('bellflower', 17, 211, 12, 0.9), drift('aster', 4, 221, 9, 0.8), drift('bellflower', -30, 226, 9, 0.8), drift('aster', -68, 208, 11, 0.8), drift('clock', 25, 194, 9, 0.7), drift('daisy', -16, 200, 10, 0.8), drift('buttercup', -46, 202, 11, 0.6),
  ],
  *build(site) {
    yield* stands(site)
    rest(site)
    // Whoever has turned to the root is brought onto it, also from the side: by the jackdaw he is set down right beside it.
    mouths(site, 'edge.root.mouth', [{ at: ROOT, yaw: S - 0.13, seen: [-1.4, 16, 201], deep: 24, run: 5, least: 4 }], (s) => s.ride.kind === 'wheel' && s.tick - (s.ride.meant ?? -9999) < 400)
    site.spot('gate', 2, 160, S)
    site.spot('view', 10, 199, S)
    // Where the jackdaw sets him down: before the root, for another try (alp/folk/fetch.ts).
    site.spot('again', 0.9, 184, S - 0.04)
  },
}
