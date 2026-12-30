import { withLine } from '../../isle/lines'
import type { Place, Site, V3 } from '../../types'
import { land, paint, RECT, roads } from './ground'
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
  // Onto the plank and out to its end, whoever only holds W.
  site.way({ id: 'gangway', pull: 2.8, points: [[-216.9, 2.8, 85.4], PLANK.from, PLANK.to] })
  const on = (x: number, z: number, up = 0): V3 => [x, (site.land(x, z) || 0) + up, z]
  // Through the HATS and out behind the saloon; one wide turn, so that he comes straight to the board and over all eight backs and the hay behind them; down to where
  // the tower stands before the Heap; past the head of the plank and up the beach; and home by the street and the PIANOS, round the folder.
  const back = 112.7
  site.way({ id: 'tour', speed: 7, points: [on(-157, 78.8), on(-162, 79.9), on(-166.5, 79.8), on(-170, 81), on(-174.5, 84), on(-179.5, 91), on(-183.6, 97), on(-184.8, 103), on(-183, 110),
    on(-181, 118.5), on(-179.2, 123), on(-175, 124.7), on(-170.8, 123), on(-169, 118.7), on(-170.8, 114.5), on(-175, back), on(-180, back), on(-184, back), on(-192, back, 2.6), on(-201, back, 2.6),
    on(-210.5, back, 2.6), on(-213, back, 2.5), on(-215.3, back - 0.3, 2.5), on(-218, 110.5), on(-217.6, 105.5), on(-215.6, 101.4), on(-216.5, 97), on(-223, 94.4), on(-229, 91), on(-231.6, 87.4), on(-228.6, 84.3), on(-223.5, 84.6), on(-217.5, 84.4),
    on(-212.4, 85), on(-209.4, 88.8), on(-207.6, 92.8), on(-205.6, 97.6), on(-199.5, 100), on(-193, 99.8), on(-185, 95.4), on(-177, 92.8), on(-169, 92), on(-165, 90), on(-160.8, 88.6), on(-158, 91), on(-152.5, 88.5)] })
}

/** trail_west_OLD: gold prairie in long waves, a river, a wooden town, and oxen who do not swim. Over the footbridge lies the West. */
export const trail: Place = withLine({
  id: 'trail', file: 'trail_west_OLD', ...RECT, roads, land, paint,
  light: { top: [0.16, 0.62, 0.86], low: [1, 0.93, 0.74], sun: [-0.62, 0.55, 0.35], shade: [0.62, 0.55, 0.78], haze: [80, 420] },
  *build(site: Site) {
    const parts: ((site: Site) => ReturnType<Place['build']>)[] = [scenery, town, tower, herd, train, west, theLine, points]
    for (const part of parts) {
      const work = part(site)
      if (work) yield* work
      yield
    }
  },
})
