import { soon } from '../../soon'
import type { Place, Site } from '../../types'
import { awake } from './awake'
import { bareHeap } from './bare'
import { bear } from './shape'
import { basket } from './basket'
import { beetle } from './beetle'
import { bottle } from './bottle'
import { down } from './down'
import { folder } from './folder'
import { machine } from './hamster'
import { takes } from './inside'
import { life } from './life'
import { beacon } from './light'
import { mat } from './mat'
import { names } from './names'
import { pads } from './pad'
import { throws } from './paper'
import { ramp } from './ramp'
import { ruler } from './ruler'
import { screen } from './screen'
import { sheets } from './sheets'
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
    const stands = life(site)
    yield
    stands.push(...sheets(site))
    stands.push(...lying())
    mat(site)
    yield
    yield* strata(site, stands)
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
