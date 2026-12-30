import { atIn } from '../../../deadwatch/ending/mesh'
import { duckling } from '../../isle/duckling'
import { find } from '../../isle/finds'
import { withLine } from '../../isle/lines'
import { machine } from '../../isle/machine'
import type { Place, Site, V3 } from '../../types'
import { theBeach } from './beach'
import { theWires } from './birds'
import { canopyFrame, desert, MAST, PUMP_AT } from './desert'
import { theDevil } from './devil'
import { theFamily } from './family'
import { folk } from './folk'
import { theGate } from './gate'
import { by, HIGH, land, paint, roads, YAW } from './ground'
import { home } from './home'
import { theLead } from './lead'
import { theLine } from './line'
import { theLights } from './lights'
import { LINE } from './loop'
import { nothing } from './nothing'
import { POOLS, thePuddles } from './puddles'
import { theStorm } from './sleeper'
import { GLASSES } from './tower'
import { wear } from './wear'

/** last exit DO NOT DELETE: a desert road high over the sea, the last filling station, half a house, and a storm that never left. */
export const exit: Place = withLine({
  id: 'exit', file: 'last exit DO NOT DELETE', x: -196, z: -150, rx: 94, rz: 78, roads, land, paint,
  timeless: true, light: {
    top: [0.25, 0.2, 0.5], low: [1, 0.58, 0.3], glow: [1.2, 0.92, 0.66], shade: [0.68, 0.55, 0.86], haze: [90, 340], clouds: 0.75, wet: 0.7,
    // Low over the sea, a little to the right of where the road ends: it shines into the storm's face, and lies in the wet road.
    sun: [-0.447, 0.42, -0.895],
  },
  pools: POOLS,
  *build(site) {
    yield* desert(site)
    yield* home(site)
    yield
    yield* wear(site)
    yield
    theFamily(site)
    theStorm(site)
    yield
    theWires(site)
    theBeach(site)
    yield
    theLead(site)
    yield
    folk(site)
    theDevil(site)
    nothing(site)
    theGate(site)
    thePuddles(site)
    theLights(site)
    machine(site, 'lastExit', -166, -119, YAW + Math.PI)
    const d = atIn(PUMP_AT, [0.45, 0, 1.25])
    duckling(site, 'exit', d[0], d[2], 0.6, { y: -6.9 })
    const mast = atIn(canopyFrame, MAST)
    find(site, 'windsock', mast[0], mast[2], { y: mast[1] + 1.35, abs: true })
    find(site, 'dad', 0, 0, { on: 'family', at: GLASSES, climb: true })
    yield
    theLine(site)
    spots(site)
  },
})

function spots(site: Site) {
  site.spot('exit', ...by(-2, 1.5), YAW)
  site.spot('gate', ...by(0, 0), YAW)
  site.spot('view', ...by(54, 12), YAW, HIGH + 7)
  site.spot('end', ...by(118, 0.5), YAW)
  site.spot('mouth', -243.2, -169.1, 0.9 + Math.PI)
  site.spot('garden', -214, -119.5, 0.9 + Math.PI)
  site.spot('wires', ...by(54, 13.4), YAW, HIGH + 7)
  site.spot('land', -213, -153, 0)
  site.way({ id: 'loop', loop: true, points: LINE.map(([x, z]): V3 => [x, site.land(x, z), z]) })
  // Up the billboard, over the edge of the roof, and through the snoring to the end; back on the other side of the road.
  const on = (along: number, right: number, up = 0): V3 => {
    const [x, z] = by(along, right)
    return [x, up ? HIGH + up : site.land(x, z), z]
  }
  site.way({ id: 'tour', points: [on(0, 1.5), on(6, 4.4), on(12.7, 9.4), on(18, 12.4), on(22.6, 13.4), on(31, 13.4, 3.4), on(40, 13.4, 7), on(49, 13, 7), on(52, 9, 7), on(53, 6), on(60, 1), on(80, 0), on(100, 0), on(118, 0), on(124, -2.2), on(116, -3),
    on(90, -2.6), on(60, -2.6), on(34, -2.8), on(12, -2.4), on(0, -1)] })
}
