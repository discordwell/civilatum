import { lazy } from 'react'
import type { Place, Site } from '../../types'
import { bear, gully, land, layerAt, outAt, TERRACE, wide } from './shape'
import { hills } from '../../land/noise'
import { river } from '../../land/river'
import { basket } from './basket'
import { beetle } from './beetle'
import { down } from './down'
import { folder, tea } from './folder'
import { covers } from './gate'
import { pads } from './pad'
import { throws } from './paper'
import { ramp } from './ramp'
import { screen } from './screen'
import { strata } from './strata'
import { sketch } from './sketch'
import { tape } from './tape'

const deg = Math.PI / 180

/** The trash: the mountain in the middle. On its top the wastebasket, and all round it what missed. */
export const heap: Place = {
  id: 'heap', file: 'Trash', x: 0, z: 0, rx: 112, rz: 112, land,
  paint(x, z, y, steep) {
    const r = outAt(x, z)
    if (r > 90 || river(x, z).d < 14) return null
    if (r < TERRACE.r + 1) return { floor: 'paper', tint: [0.93, 0.91, 0.88] }
    // It lies thicker the higher one gets.
    const snow = hills(x / 7, z / 7, 43) * 0.6 + hills(x / 3, z / 3, 44) * 0.4
    if (snow > 0.62 - (y - 8) * 0.035) return { floor: 'paper', tint: [0.97, 0.95, 0.9] }
    return { floor: 'paper', tint: layerAt(y + hills(x / 12, z / 12, 45) * 0.8).tint }
  },
  roads: [wide, gully, tea],
  Over: lazy(() => import('./gateview')), covers,
  *build(site: Site) {
    site.spot('foot', 0, 98, 90 * deg)
    site.spot('heap', 0, 98, 90 * deg)
    site.spot('view', -12, 30, -70 * deg)
    site.spot('roll', 3, 27, -10 * deg)
    site.spot('land', 62, -22.6, 180 * deg)
    site.spot('terrace', -26, -20, 250 * deg)
    site.spot('top', -1, -6.4, 180 * deg, 73.8)
    site.spot('pad', 0, -90, -90 * deg)
    site.spot('tape', ...([bear(63, 96, 0)[0], bear(63, 96, 0)[2]] as const), 153 * deg)
    folder(site)
    sketch(site)
    screen(site)
    pads(site)
    tape(site)
    yield
    yield* strata(site)
    yield* basket(site)
    ramp(site)
    down(site)
    beetle(site)
    throws(site)
  },
}
