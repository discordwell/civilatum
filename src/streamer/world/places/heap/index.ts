import { soon } from '../../soon'
import type { Place, Site } from '../../types'
import { bear, gully, hollow, land, layerAt, outAt, TERRACE, wide } from './shape'
import { hills } from '../../land/noise'
import { river } from '../../land/river'
import { basket } from './basket'
import { beetle } from './beetle'
import { bottle } from './bottle'
import { desk } from './desk'
import { down } from './down'
import { folder, tea } from './folder'
import { machine } from './hamster'
import { takes } from './inside'
import { life } from './life'
import { beacon } from './light'
import { mat } from './mat'
import { names } from './names'
import { pads } from './pad'
import { throws } from './paper'
import { lay, pages } from './pages'
import { ramp } from './ramp'
import { rubble } from './rubble'
import { giants } from './rubble/giants'
import { lamps } from './rubble/lamps'
import { ruler } from './ruler'
import { screen } from './screen'
import { screens } from './screens'
import { sheets } from './sheets'
import { strata } from './strata'
import { tape } from './tape'
import { trestles } from './trestles'
import { acts, aloft, lying } from './way'
import { coloured } from './way/coloured'

const deg = Math.PI / 180

/** The trash: the mountain in the middle. On its top the wastebasket, and all round it what missed. */
export const heap: Place = {
  id: 'heap', file: 'Trash', x: 0, z: 0, rx: 112, rz: 112, land,
  // What missed lies on it, the thicker the higher; between it one sees the layers.
  paint(x, z, y) {
    const r = outAt(x, z)
    if (r > 94 || river(x, z).d < 14) return null
    if (r < TERRACE.r + 1) return { floor: 'paper', tint: [0.65, 0.62, 0.59] }
    // The hole, from where the ground breaks off: another floor than the layers, so that a line runs round it. Of one floor their colours ran down its walls in stripes. It has to stay
    // stone: that shakes whoever falls in, and card does not.
    if (hollow(x, z)) return { floor: 'stone', tint: [0.33, 0.27, 0.28] }
    const snow = hills(x / 8, z / 8, 43) * 0.62 + hills(x / 3.4, z / 3.4, 44) * 0.38
    if (snow > 0.6 - (y - 9) * 0.034) return { floor: 'paper', tint: [0.5, 0.46, 0.45] }
    const [cr, cg, cb] = layerAt(y + hills(x / 12, z / 12, 45) * 0.7).tint
    return { floor: 'card', tint: [cr * 0.68, cg * 0.62, cb * 0.7] }
  },
  // One sees far from up here.
  // And in the dust over all of it the light is that of the end of an afternoon.
  light: { low: [1, 0.89, 0.71], glow: [1.17, 1.01, 0.83], shade: [0.62, 0.56, 0.84], haze: [160, 740] },
  layer: (x, z, y) => (outAt(x, z) > 92 || y > TERRACE.y - 0.4 ? null : layerAt(y).id),
  roads: [wide, gully, tea],
  Over: soon(() => import('./gateview')), takes,
  // Out on the ramp there is only the wind.
  hear: (s) => (aloft(s) ? { hush: true } : null),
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
    for (const part of [folder, bottle, screen, pads, machine, tape, ruler]) {
      part(site)
      yield
    }
    // Whoever is alive has to be seen: the birds say when it will blow.
    const alive = life(site), stands: (readonly [x: number, z: number, room: number])[] = [...alive]
    yield
    stands.push(...sheets(site))
    stands.push(...lying())
    mat(site)
    yield
    stands.push(...(yield* strata(site, stands)))
    stands.push(...screens(site))
    yield
    // First where the pages will open: nothing may stand before them.
    const leaves = yield* lay(site, stands, alive)
    yield* rubble(site, alive, leaves.filter((p) => p.what).map((p) => [p.at[0], p.at[2], 1.4]))
    giants(site)
    yield
    lamps(site, alive)
    desk(site)
    yield
    // White from the beginning, as the way itself is: in the beta the mountain round them is still a grey plan.
    pages(coloured(site), leaves)
    yield
    yield* basket(site)
    ramp(site)
    yield
    yield* names(site)
    const receipt = down(site)
    yield
    trestles(site, receipt)
    acts(site)
    // A ball of paper that comes down the way is as white as it is before anything else has its colour.
    for (const part of [beetle, throws]) {
      yield
      part(coloured(site))
    }
    yield
    beacon(site)
  },
}
