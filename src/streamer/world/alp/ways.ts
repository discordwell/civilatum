import { hills, mix, rise } from '../land/noise'
import type { Paint, RGB, Road } from '../types'
import { track } from './path'

// The paths. The round goes once round everything; the others belong to nobody else. What a place has for itself it lays itself.

const EARTH: RGB = [0.62, 0.5, 0.38]
const earth: Paint = { floor: 'dirt', tint: EARTH }
/** What the round is made of from place to place: brown with needles along the wood, dark where the wet stands, pale where the wind dries it, grey with grit beside the brook. Where, how far that goes, and its colour. */
const SOILS: readonly (readonly [x: number, z: number, r: number, tint: RGB])[] = [
  [-178, -166, 62, [0.47, 0.37, 0.27]], [233, 122, 26, [0.42, 0.33, 0.25]], [238, 84, 14, [0.47, 0.37, 0.27]], [172, 188, 60, [0.72, 0.6, 0.46]], [188, -34, 46, [0.58, 0.52, 0.44]], [134, -134, 34, [0.5, 0.42, 0.29]],
  [-262, -124, 34, [0.68, 0.55, 0.42]], [-252, 24, 44, [0.66, 0.53, 0.42]], [-196, 146, 50, [0.7, 0.59, 0.46]], [0, 94, 60, [0.64, 0.56, 0.46]],
]
const soil = (x: number, z: number): Paint => {
  let c: RGB = EARTH
  for (const [px, pz, r, tint] of SOILS) c = [0, 1, 2].map((k) => mix(c[k]!, tint[k]!, 1 - rise(0.35, 1, Math.hypot(x - px, z - pz) / r))) as unknown as RGB
  const k = 1 + 0.07 * hills(x / 7, z / 7, 61)
  return { floor: 'dirt', tint: [c[0] * k, c[1] * k, c[2] * k] }
}
/** Where the rain stays, and where it runs off. */
export const PUDDLE = [233, 122] as const, DITCH = [238, 84] as const
/** Clockwise on the map: out of the yard past the garden, along the abyss into the sun, up beside the brook, over the high meadow, along the wood, down past the tree and the hens. */
export const ROUND = track({
  wide: 9, steep: 11, fast: 10,
  corners: [
    [0, 90, 80], [48, 97, 60], [84, 122, 28], [89, 163, 22], [184, 196, 26], [222, 154, 40], [240, 104, 40], [236, 52, 60], [197, -6, 50], [176, -52, 24], [112, -70, 24], [128, -122, 40], [142, -162, 24],
    [108, -184, 30], [70, -190, 60], [28, -194, 60], [-20, -192, 60], [-66, -184, 60], [-112, -178, 60], [-156, -170, 60], [-198, -156, 40], [-262, -143, 21], [-264, -105, 19], [-213, -98, 17], [-237, -58, 30], [-239, -36, 40], [-250, 16, 40],
    [-264, 48, 25], [-222, 78, 23], [-242, 117, 24], [-204, 140, 34], [-152, 168, 40], [-104, 158, 40], [-76, 128, 40], [-44, 101, 40],
  ],
  swells: [
    // Over this one comes the sun.
    { at: [112, 172], high: 1, before: 14, after: 14, lip: true },
    // A ditch across it, and a plank over that.
    { at: DITCH, high: -1.6, before: 5, after: 5 },
    // Beside the brook it goes up as stairs do for whoever carries a churn: steep, and then a place to breathe.
    { at: [204, 4], high: 1.3, before: 16, after: 16 }, { at: [177, -46], high: 1.2, before: 16, after: 18 }, { at: [120, -92], high: -1, before: 12, after: 12 }, { at: [124, -176], high: 0.9, before: 14, after: 14, lip: true },
    // Along the high meadow it goes up and down as the ground breathes.
    { at: [48, -192], high: 1, before: 18, after: 18 }, { at: [-42, -188], high: 1.2, before: 18, after: 18 }, { at: [-92, -181], high: -0.9, before: 18, after: 18 },
    // And down: five times it lets him go, and each time a bend catches him.
    { at: [-224, -151], high: 1.5, before: 13, after: 15, lip: true }, { at: [-247, -104], high: 0.9, before: 11, after: 12, lip: true }, { at: [-238, -46], high: 1.7, before: 13, after: 16, lip: true }, { at: [-243, -10], high: 1.6, before: 12, after: 15, lip: true },
    { at: [-244, 61], high: 1.1, before: 11, after: 13, lip: true }, { at: [-214, 134], high: 0.9, before: 14, after: 14, lip: true },
    { at: [-168, 159], high: 0.9, before: 16, after: 16 }, { at: [-64, 118], high: 0.8, before: 13, after: 13, lip: true },
  ],
  ponds: [{ at: PUDDLE, deep: 0.8, flat: 9, over: 12 }],
  necks: [{ at: [132, -134], wide: 5.6, long: 34 }],
})
const round: Road = { id: 'round', wide: 9, loop: true, main: true, paint: soil, points: ROUND.points, banks: ROUND.banks, wides: ROUND.wides }
/** Past the hut, on its sunny side: the shortest way down, and for the brave. First the rain has washed it out, as deep as he is high, and one can swing up its walls; then somebody's stick lies across it, and it throws him over that; and then it goes through the washing and out onto the round. */
export const SHORT = track({
  open: true, wide: 6.5, steep: 16, fast: 11,
  corners: [[28, -194, 0.1], [37, -166, 26], [32, -134, 26], [47, -104, 26], [70, -78, 24], [70, -40, 40], [66, 0, 60], [64.5, 46, 60], [66.5, 80, 24], [50, 100.5, 0.1]],
  swells: [{ at: [33, -140], high: -2.7, before: 22, after: 52 }, { at: [69.5, -34], high: 1.3, before: 11, after: 13, lip: true }, { at: [65, 10], high: 1.1, before: 11, after: 14, lip: true }],
  necks: [{ at: [40, -118], wide: 4.4, long: 52 }],
})
/** From between ox and wood up to the gap in the wall. */
export const TO_WALL: readonly (readonly [x: number, z: number])[] = [[-112, -178], [-117, -206], [-108, -234], [-118, -262], [-107, -290], [-115, -316], [-112, -336], [-110, -352]]
export const ROADS: readonly Road[] = [
  round,
  { id: 'short', wide: 6.5, steep: 17, paint: earth, points: SHORT.points, banks: SHORT.banks, wides: SHORT.wides },
  // Up through the grass to where the wall has fallen down.
  { id: 'to-wall', wide: 5, steep: 15, paint: earth, points: TO_WALL },
  // Out to where one sees everything.
  { id: 'to-edge', wide: 6, paint: earth, points: [[0, 92], [-4, 122], [8, 152], [2, 184], [-2, 204]] },
  // Up to the last snow and the cableway.
  { id: 'to-rocks', wide: 7, steep: 14, paint: earth, points: [[70, -190], [72, -218], [60, -246], [84, -272], [122, -292], [160, -316], [204, -322], [238, -302], [252, -270], [256, -244]] },
]
