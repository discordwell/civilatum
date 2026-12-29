import type { Place } from '../../types'
import { desert } from './desert'
import { theFamily } from './family'
import { by, land, paint, roads, YAW } from './ground'
import { home } from './home'
import { theStorm } from './sleeper'

/** last exit DO NOT DELETE: a desert road high over the sea, the last filling station, half a house, and a storm that never left. */
export const exit: Place = {
  id: 'exit', file: 'last exit DO NOT DELETE', x: -196, z: -150, rx: 94, rz: 78, roads, land, paint,
  light: {
    top: [0.34, 0.24, 0.54], low: [1, 0.54, 0.29], glow: [1.12, 0.94, 0.78], shade: [0.6, 0.44, 0.76], haze: [90, 300], clouds: 0.5,
  },
  *build(site) {
    yield* desert(site)
    yield* home(site)
    theFamily(site)
    theStorm(site)
    yield
    site.spot('exit', ...by(-2, 1.5), YAW)
    site.spot('gate', ...by(0, 0), YAW)
    site.spot('view', -168, -149, YAW, 19)
    site.spot('end', ...by(118, 0.5), YAW)
    site.spot('mouth', -243.2, -169.1, 0.9 + Math.PI)
    site.spot('machine', -166, -119, 0)
    site.spot('land', -213, -153, 0)
  },
}
