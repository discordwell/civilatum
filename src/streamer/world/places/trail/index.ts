import { withLine } from '../../isle/lines'
import { mouths } from '../../isle/mouth'
import type { Place, Site, V3 } from '../../types'
import { bareTrail } from './bare'
import { down } from './ground'
import { herd } from './herd'
import { theLine } from './line'
import { BRIDGE } from './low'
import { LOG, PLANK, scenery } from './scenery'
import { town } from './street'
import { tower } from './tower'
import { train } from './train'
import { west } from './west'

const deg = Math.PI / 180

/** The points the rest of the island knows: where one comes in, the postcard, and a round past the best of it. */
function points(site: Site): void {
  site.spot('trail', -150, 76, -151 * deg)
  site.spot('gate', -161, 82, -151 * deg)
  site.spot('view', -228, 80, 26 * deg)
  site.spot('river', -200, 80, 140 * deg)
  site.spot('hill', -246, 122, 90 * deg)
  site.spot('log', LOG.from[0] + 1.5, LOG.from[2] + 1.4, 138 * deg)
  site.spot('backs', -182, 112, Math.PI)
  site.spot('plank', -218.1, 89, 73 * deg)
  site.spot('bridge', BRIDGE.x, BRIDGE.z + 6, 90 * deg)
  mouths(site, 'trail.bridge.mouths', [
    { at: [BRIDGE.x, 3.2, BRIDGE.z], yaw: Math.PI / 2, seen: [BRIDGE.x, 3.2, BRIDGE.z - 6], deep: 24, run: 5, most: 7 },
  ])
  mouths(site, 'trail.backs.mouths', [{ at: [-176.6, 6.3, 112.7], yaw: Math.PI, seen: [-186, 6.3, 112], deep: 24, run: 5 }])
  // The head of the plank, from the town, along the beach and out of the water.
  mouths(site, 'trail.plank.mouths', [
    { at: PLANK.from, yaw: Math.atan2(PLANK.from[2] - PLANK.to[2], PLANK.to[0] - PLANK.from[0]), seen: [PLANK.from[0] + 1.5, PLANK.from[1], PLANK.from[2] - 5], deep: 24, run: 4, most: 6.5 },
  ])
  // And its foot, for whoever swims and wants up to the town.
  mouths(site, 'trail.plank.foot', [{ at: PLANK.to, yaw: Math.atan2(PLANK.to[2] - PLANK.from[2], PLANK.from[0] - PLANK.to[0]), deep: 24, run: 5, wet: true }])
  // Onto the plank and out to its end, whoever only holds W.
  site.way({ id: 'gangway', pull: 2.8, points: [[-216.9, 2.8, 85.4], PLANK.from, PLANK.to] })
  const on = (x: number, z: number, up = 0): V3 => [x, (site.land(x, z) || 0) + up, z]
  // Down the street, through the HATS and out by the gate; one wide turn round the back of the town, so that he comes straight to the board and over all
  // eight backs and the hay behind them; down to where the tower stands before the Heap; past the head of the plank and up the beach; and home through the PIANOS.
  const back = 112.7, street = (u: number, v: number): V3 => { const p = down(u, v); return on(p.x, p.z) }
  site.way({ id: 'tour', speed: 7, points: [on(-155, 79), street(0, 0), street(10, 0), street(20, -1.8), street(28, -4.4), street(35, -5.1), street(43, -5.1), street(51, -2.4), street(54.5, 1.5), street(53.5, 6.4), on(-203, 105.4),
    on(-196, 106.6), on(-188, 106.8), on(-180.5, 107), on(-175.4, 108.6), on(-174.4, 111.4), on(-177.5, back), on(-181, back), on(-184, back), on(-192, back, 2.6), on(-201, back, 2.6),
    on(-210.5, back, 2.6), on(-213, back, 2.5), on(-215.3, back - 0.3, 2.5), on(-218, 110.5), on(-218.6, 104), on(-222, 98), on(-228, 93), on(-231.4, 88), on(-228.6, 84.3), on(-223.5, 84.6), on(-217.5, 84.4),
    on(-213.6, 87.4), on(-212.6, 92), street(51.5, 0.6), street(46, 4.6), street(43, 5.1), street(35, 5.1), street(28, 3.2), street(18, 1.4), street(8, 1.2), street(0, 0.6), on(-155.5, 80.6), on(-152.5, 84)] })
}

/** trail_west_OLD: gold prairie in long waves, a river, a wooden town, and oxen who do not swim. Over the footbridge lies the West. */
export const trail: Place = withLine({
  ...bareTrail,
  *build(site: Site) {
    const parts: ((site: Site) => ReturnType<Place['build']>)[] = [scenery, town, tower, herd, train, west, theLine, points]
    for (const part of parts) {
      const work = part(site)
      if (work) yield* work
      yield
    }
  },
})
