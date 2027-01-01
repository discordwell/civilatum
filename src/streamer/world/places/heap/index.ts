import { soon } from '../../soon'
import type { Place, Site } from '../../types'
import { awake } from './awake'
import { bareHeap } from './bare'
import { bear } from './shape'
import { basket } from './basket'
import { beetle } from './beetle'
import { bottle } from './bottle'
import { desk } from './desk'
import { down } from './down'
import { fairy } from './fairy'
import { folder } from './folder'
import { foot } from './foot'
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
import { keepsOff, sides } from './sides'
import { strata } from './strata'
import { tape } from './tape'
import { trestles } from './trestles'
import { acts, aloft, lying } from './way'
import { coloured } from './way/coloured'
import { goesUp } from './way/hands'

const deg = Math.PI / 180

/** The trash: the mountain in the middle. On its top the wastebasket, and all round it what missed. */
export const heap: Place = {
  ...bareHeap,
  Over: soon(() => import('./gateview')), takes,
  // Up the mountain he needs other hands than on a road.
  leads: goesUp,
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
    stands.push(...(yield* strata(keepsOff(site), stands)))
    stands.push(...screens(site))
    yield
    // First where the pages will open: nothing may stand before them.
    const leaves = yield* lay(site, stands, alive)
    yield* rubble(keepsOff(site), alive, leaves.filter((p) => p.what).map((p) => [p.at[0], p.at[2], 1.4]))
    giants(site)
    sides(site)
    fairy(site)
    yield
    lamps(site, alive)
    foot(site)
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
    awake(site)
  },
}
