import type { Place, Site, V3 } from '../../types'
import { land, paint, RECT, roads } from './ground'
import { herd } from './herd'
import { BRIDGE, LOG, PLANK, scenery } from './scenery'
import { town } from './street'
import { tower } from './tower'
import { train } from './train'
import { west } from './west'

const deg = Math.PI / 180

/** The points the rest of the island knows: where one comes in, the postcard, and a round past the best of it. */
function points(site: Site): void {
  site.spot('trail', -150, 76, -151 * deg)
  site.spot('gate', -161, 82, -151 * deg)
  site.spot('view', -238, 76, 17 * deg)
  site.spot('river', -200, 80, 140 * deg)
  site.spot('hill', -246, 122, 90 * deg)
  site.spot('log', LOG.from[0] + 1.5, LOG.from[2] + 1.4, 138 * deg)
  site.spot('backs', -182, 112, Math.PI)
  site.spot('plank', PLANK.from[0] - 2, PLANK.from[2] + 6, 78 * deg)
  site.spot('bridge', BRIDGE.x, BRIDGE.z + 6, 90 * deg)
  const on = (x: number, z: number, up = 0): V3 => [x, (site.land(x, z) || 0) + up, z]
  site.way({ id: 'tour', speed: 7, points: [on(-161, 82), on(-166, 82), on(-170, 81), on(-175.6, 84.2), on(-180, 92.6), on(-183, 99), on(-184, 105), on(-180.4, 109.4), on(-182.6, 112), on(-192, 112, 2.6), on(-201, 112, 2.6), on(-210.5, 112, 2.6),
    on(-215, 111), on(-219, 102), on(-219, 88), on(-216.6, 80.5), [-215.5, 2.9, 80], [-212.4, 1.4, 70.4], [-215.5, 2.9, 80], on(-215.6, 86), on(-213, 95), on(-206, 98.6), on(-196, 98.4), on(-186, 95.8), on(-176, 90.3), on(-172, 83), on(-168, 80), on(-161, 82)] })
}

/** trail_west_OLD: gold prairie in long waves, a river, a wooden town, and oxen who do not swim. Over the footbridge lies the West. */
export const trail: Place = {
  id: 'trail', file: 'trail_west_OLD', ...RECT, roads, land, paint,
  light: { top: [0.16, 0.62, 0.86], low: [1, 0.93, 0.74], sun: [-0.62, 0.55, 0.35], shade: [0.62, 0.55, 0.78], haze: [80, 420] },
  *build(site: Site) {
    const parts: ((site: Site) => ReturnType<Place['build']>)[] = [scenery, town, tower, herd, train, west, points]
    for (const part of parts) {
      const work = part(site)
      if (work) yield* work
      yield
    }
  },
}
