import type { Paint, Road } from '../../../types'
import { gregsBank } from '../../folk'
import { band, field, high, mown, type Sown } from '../../flora/sown'
import { CHUTE, COCK, FIELD, GLADE, GREG, RACKS } from './plan'

// The ground of the high meadow: the hill behind Greg, the paths a mouse has made, and what grows where. In the west it stands uncut, in the east somebody has mown.

export const { land, paint } = gregsBank(GREG)

/** Trodden by nobody larger than he is: as wide as he needs, and grass on it. */
const run: Paint = { floor: 'dirt', tint: [0.55, 0.47, 0.34] }
const TUNNEL: Road = { id: 'meadow.tunnel', wide: 2.8, paint: run, points: [[-39, -151], [-31, -150.8], [-23, -153], [-15.6, -157.6], [-10.6, -164], [-9.4, -171.4], [-10, -179], [-11.4, -187.5]] }
export const roads: readonly Road[] = [
  // Off the round, through the clocks, in a tunnel of grass, and out of it right under Greg's nose.
  { id: 'meadow.in', wide: 3.4, paint: run, points: [[-104, -179], [-97, -177], [-91, -173.5], [-84, -170.5]] },
  TUNNEL,
  // Up through the uncut grass, past the spring, along the hill to his rump; and on to the path up to the rocks.
  { id: 'meadow.top', wide: 3.6, steep: 15, paint: run, points: [[-108, -179], [-101, -190], [-93, -203], [-86, -216], [-70, -229], [-50, -242], [-30, -250], [-8, -251.5], [12, -251.5], [36, -251], [60, -246]] },
  // Up behind him, round in a wide bow, and straight down onto his tail: whoever comes to it out of a sharp bend rolls past it.
  { id: 'meadow.spur', wide: 5.6, steep: 17, main: true, paint: run, points: [[-64, -234.5], [-56, -247], [-47, -256.5], [-38.5, -261.5], [-31, -261.5], [-26, -257.5], [-23, -251.5], [-21.2, -246], [-20, -240.5]] },
]

/** Across the clearing nobody has made a path: he goes right through them. And then on through the tunnel, for whoever comes out of the storm at full speed would miss its first bend. */
export const THROUGH: readonly (readonly [x: number, z: number])[] = [[-86, -171.5], [-81, -169.5], [-73, -164], [-64, -162.5], [-56, -156.5], [-47, -153.5], ...TUNNEL.points.map((q) => [q[0], q[1]] as const)]
const RUNS = -Math.atan2(GLADE.way[1], GLADE.way[0])
const GLADE_TURF: Sown = { at: GLADE.at, size: GLADE.half, yaw: RUNS, soft: 3, grass: 0.95, thick: 1, damp: 0.5, flowers: 0 }
/** Forty of them, and thick enough that each hears the next one burst (storm.ts). */
const GLADE_CLOCKS: Sown = { at: GLADE.at, size: [GLADE.half[0] - 2, GLADE.half[1] - 4.5], yaw: RUNS, soft: 1.5, field: 'clock', flowers: 0.82 }
const W = FIELD.x - FIELD.rx
export const flora: readonly Sown[] = [
  // Uncut, on both sides of the round, as high as houses; it opens where one sees him.
  { ...high((W - 36) / 2, -222, [36, 26], 7.4), damp: 0.55 }, { ...high((W - 26) / 2, -159, [40, 21], 7), damp: 0.45 },
  { ...high(-14, -157, [15, 15], 7.6), damp: 0.5 },
  // Along the hill it is shorter, and thin.
  { ...mown(-20, -252, 74, 8), grass: 1.1, soft: 4 },
  // Mown: all of the east.
  { ...mown(48, -200, 44, 60), damp: 0.3, soft: 5 },
  // And where he lies he has eaten what he could reach. Round that it is blue, as far as somebody has mown: one sees him over it from the round.
  { at: [GREG.at[0], GREG.at[2] + 2], size: 25, soft: 7, grass: 0.75, thick: 1, damp: 0.5 },
  band('bellflower', [[-35, -226], [-35, -210], [-30, -202]], 7, 1.6, 3), band('bellflower', [[-56, -196.5], [-42, -199], [-28, -201]], 5, 1.6, 2.5), field('bellflower', 24, -211, [38, 19], 1.5), field('bellflower', 94, -224, [16, 26], 1.1, 9), { at: [GREG.at[0], GREG.at[2]], size: [9.5, 20], soft: 3, flowers: 0 },
  // Through hay nothing grows.
  ...RACKS.map(({ at, yaw, long, wide }): Sown => ({ at, yaw, size: [long + 1.5, wide + 1.5], soft: 1.5, flowers: 0 })), { at: [0, 0], along: CHUTE.map(([x, , z]) => [x, z] as const), size: 8, soft: 2, flowers: 0 }, { at: [43, -207], size: 13, soft: 2, flowers: 0 },
  { at: [6, -174], size: [14, 14], soft: 5, grass: 0.7, thick: 1 },
  // The clearing of the clocks: turf, and nothing in it but them (clocks.ts).
  GLADE_TURF, GLADE_CLOCKS,
  // Up the hill it is a wood too; and in one place there is a slit in it, and through that one sees the ox, and knows where one is going.
  { at: [-96, -196], size: 6.5, along: [[-103, -187], [-101, -190], [-93, -203], [-86, -216], [-78, -223]], soft: 1.5, grass: 9.4, thick: 1, damp: 0.6, closes: true },
  { at: [-60, -214], size: 3.4, along: [[-86, -213], [-60, -214.5], [-34, -213]], soft: 1.4, grass: 1.1, thick: 0.9 },
  // In the tunnel it stands so close and so high that the blades meet over him.
  { at: [-20, -152], size: 7, along: TUNNEL.points.slice(0, 6).map((q): [number, number] => [q[0], q[1]]), soft: 1.5, grass: 9.6, thick: 1, damp: 0.6, flowers: 0.4, closes: true },
  { at: [-95, -208], size: 12, soft: 4, grass: 1, thick: 1, damp: 0.95 },
  { ...mown(COCK[0], COCK[1], 13), soft: 4, flowers: 0.5 },
]
