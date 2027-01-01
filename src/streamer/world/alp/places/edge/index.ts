import type { Place } from '../../../types'
import { band, few, field, high, mown, one } from '../../flora/sown'
import { lie } from './land'
import { rest } from './rests'
import { mouths } from '../../../isle/mouth'
import { ROOT, stands } from './things'

// Where the alp ends: a bench for people who look, a rail over the abyss, a wayside cross. .drafts/streamer/units/finished/yard.md

const S = -Math.PI / 2
export const edge: Place = {
  id: 'edge', file: 'edge', x: -10, z: 172, rx: 88, rz: 72,
  land: lie,
  // Up here the wind keeps it short, and at the rim, before the clouds, it is blue as far as one sees; through the middle goes a way that is free, to the root.
  flora: [
    { ...mown(-14, 206, 66, 27), damp: 0.4 },
    field('bellflower', 38, 212, [26, 20], 1.5), band('bellflower', [[18.4, 196], [22, 200.5], [28, 208]], 4.5, 1.6, 2.5), field('bellflower', -34, 222, [20, 14]), band('bellflower', [[-44, 223], [-24, 224], [2, 225], [22, 225], [58, 221]], 6, 1.5, 3),
    { at: [6, 186], along: [[-2, 176], [2, 199], [4, 214]], size: 9.5, soft: 2, flowers: 0 }, ...few('bellflower', 10.7, 194.8, 3),
    // On the first way anybody takes, straight on out of the door: he rolls into one, and it flies before the sun. Two stand on the path, and one where whoever holds nothing but W comes by.
    one('clock', -4.8, 112), one('clock', 9.6, 153.5), one('clock', 17.3, 147), { at: [17.3, 147], size: 5, grass: 0.9 },
    { ...high(-24, 168, [13, 17], 7), soft: 5 }, { ...high(38, 172, [15, 18], 6.5), soft: 5 },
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
