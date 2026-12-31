import { clamp, mix, rise } from '../../../land/noise'
import type { Paint, Road } from '../../../types'
import { drift, high, mown, type Sown } from '../../flora/sown'
import { COCK, FIELD, GLADE, GREG, SPUR } from './plan'

// The ground of the high meadow: the hill behind Greg, the paths a mouse has made, and what grows where. In the west it stands uncut, in the east somebody has mown.

/** How far beside a line a point is, and how far along it, 0 to 1. */
function beside(x: number, z: number, [ax, az]: readonly number[], [bx, bz]: readonly number[]): [far: number, u: number] {
  const [dx, dz] = [bx! - ax!, bz! - az!], u = clamp(((x - ax!) * dx + (z - az!) * dz) / (dx * dx + dz * dz))
  return [Math.hypot(ax! + dx * u - x, az! + dz * u - z), u]
}
export function land(x: number, z: number, y: number): number {
  const [far, u] = beside(x, z, SPUR.from, SPUR.to), k = 1 - rise(SPUR.flat, SPUR.wide, far)
  return k ? Math.max(y, mix(y, mix(SPUR.from[2], SPUR.to[2], u), k)) : y
}

/** Over the spur it is turf wherever one looks, however steep its sides are. */
export function paint(x: number, z: number): Paint | null {
  return beside(x, z, SPUR.from, SPUR.to)[0] < SPUR.wide + 3 ? { floor: 'grass', tint: [0.42, 0.58, 0.24] } : null
}

/** Trodden by nobody larger than he is: as wide as he needs, and grass on it. */
const run: Paint = { floor: 'dirt', tint: [0.55, 0.47, 0.34] }
export const roads: readonly Road[] = [
  // Off the round, through the clocks, in a tunnel of grass round to where Greg looks.
  { id: 'meadow.in', wide: 3.4, paint: run, points: [[-104, -179], [-97, -177], [-91, -173.5], [-84, -170.5]] },
  { id: 'meadow.tunnel', wide: 3.4, paint: run, points: [[-33, -145.8], [-26, -147], [-19, -151.5], [-13, -159], [-10.5, -169], [-14, -179], [-25, -187.5]] },
  // Up through the uncut grass, past the spring, along the hill to his rump; and on to the path up to the rocks.
  { id: 'meadow.top', wide: 3.6, steep: 15, paint: run, points: [[-108, -179], [-101, -190], [-93, -203], [-86, -216], [-70, -229], [-50, -242], [-30, -250], [-8, -251.5], [12, -251.5], [36, -251], [60, -246]] },
  { id: 'meadow.spur', wide: 4, steep: 15, main: true, paint: run, points: [[-38, -248.5], [-29, -250.3], [-23.6, -248.6], [-20.4, -243.6], [-18.7, -237.5], [-17.6, -232]] },
]

/** Across the clearing nobody has made a path: he goes right through them. */
export const THROUGH: readonly (readonly [x: number, z: number])[] = [[-86, -171.5], [-81, -169.5], [-73, -164], [-64, -162.5], [-56, -156], [-47, -153.5], [-39, -147.5], [-32, -145]]
const RUNS = -Math.atan2(GLADE.way[1], GLADE.way[0])
const GLADE_TURF: Sown = { at: GLADE.at, size: GLADE.half, yaw: RUNS, soft: 3, grass: 0.95, thick: 1, damp: 0.5, flowers: 0 }
/** Forty of them, and thick enough that each hears the next one burst (storm.ts). */
const GLADE_CLOCKS: Sown = { at: GLADE.at, size: [GLADE.half[0] - 2, GLADE.half[1] - 4.5], yaw: RUNS, soft: 1.5, flowers: { clock: 0.7 } }
const W = FIELD.x - FIELD.rx
export const flora: readonly Sown[] = [
  // Nobody has a clock beside the clearing: there are forty, and they are in there.
  { at: [-55, -200], size: [55, 60], flowers: { clock: 0 } },
  // Uncut, on both sides of the round, as high as houses; it opens where one sees him.
  { ...high((W - 36) / 2, -222, [36, 26], 7.4), damp: 0.55 }, { ...high((W - 26) / 2, -159, [40, 21], 7), damp: 0.45 },
  { ...high(-16, -157, [15, 15], 7.6), damp: 0.5 },
  // Along the hill it is shorter, and thin.
  { ...mown(-20, -252, 74, 8), grass: 1.1, soft: 4 },
  // Mown: all of the east.
  { ...mown(48, -200, 44, 60), damp: 0.3, soft: 5, flowers: 0.35 },
  // And where he lies he has eaten what he could reach.
  { at: [GREG.at[0], GREG.at[1] + 2], size: 25, soft: 7, grass: 0.75, thick: 1, damp: 0.5, flowers: { clover: 0.7, daisy: 0.5, dandelion: 0.25, sorrel: 0, yarrow: 0 } },
  { at: [6, -174], size: [14, 14], soft: 5, grass: 0.7, thick: 1, flowers: { daisy: 0.8, buttercup: 0.3 } },
  // The clearing of the clocks: turf, and nothing in it but them (clocks.ts).
  GLADE_TURF, GLADE_CLOCKS,
  // Where flowers stand as tall as lamp posts.
  { at: [-93, -209], size: 11, soft: 4, grass: 1, thick: 1, damp: 0.95, flowers: { buttercup: 0.9, bellflower: 0.6, dandelion: 0.4, clock: 0 } },
  drift('sorrel', -48, -205, 16, 0.6), drift('bellflower', -42, -192, 9, 0.7), drift('yarrow', -78, -194, 9, 0.6), drift('buttercup', -80, -186, 8, 0.7), drift('bellflower', -30, -178, 9, 0.6), drift('aster', -20, -252, 22, 0.8),
  drift('sorrel', -82, -152, 14, 0.5), drift('clover', -14, -199, 9, 1),
  { ...mown(COCK[0], COCK[1], 13), soft: 4, flowers: 0.5 },
]
