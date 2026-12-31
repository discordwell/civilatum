import type { Paint, Road } from '../types'
import { track } from './path'

// The paths. The round goes once round everything; the others belong to nobody else. What a place has for itself it lays itself.

const earth: Paint = { floor: 'dirt', tint: [0.62, 0.5, 0.38] }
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
    // Where the rain stays.
    { at: [234, 120], high: -0.9, before: 14, after: 14 },
    // Beside the brook it goes up as stairs do for whoever carries a churn: steep, and then a place to breathe.
    { at: [204, 4], high: 1.3, before: 16, after: 16 }, { at: [177, -46], high: 1.2, before: 16, after: 18 }, { at: [120, -92], high: -1, before: 12, after: 12 }, { at: [124, -176], high: 0.9, before: 14, after: 14, lip: true },
    // Along the high meadow it goes up and down as the ground breathes.
    { at: [48, -192], high: 1, before: 18, after: 18 }, { at: [-42, -188], high: 1.2, before: 18, after: 18 }, { at: [-92, -181], high: -0.9, before: 18, after: 18 },
    // And down: five times it lets him go, and each time a bend catches him.
    { at: [-222, -151], high: 1.2, before: 14, after: 13, lip: true }, { at: [-240, -102], high: 1.1, before: 13, after: 13, lip: true }, { at: [-238, -46], high: 1.5, before: 15, after: 14, lip: true }, { at: [-243, -10], high: 1.4, before: 14, after: 14, lip: true },
    { at: [-242, 63], high: 1, before: 13, after: 13, lip: true }, { at: [-214, 134], high: 0.9, before: 14, after: 14, lip: true },
    { at: [-168, 159], high: 0.9, before: 16, after: 16 }, { at: [-64, 118], high: 0.8, before: 13, after: 13, lip: true },
  ],
  necks: [{ at: [132, -134], wide: 5.6, long: 34 }],
})
const round: Road = { id: 'round', wide: 9, loop: true, main: true, paint: earth, points: ROUND.points, banks: ROUND.banks, wides: ROUND.wides }
export const ROADS: readonly Road[] = [
  round,
  // Past the hut, on its sunny side: the shortest way down, and the fastest.
  { id: 'short', wide: 6.5, steep: 17, paint: earth, points: [[28, -194], [34, -166], [20, -136], [36, -106], [62, -78], [70, -44], [66, -6], [62, 34], [44, 70], [24, 88]] },
  // Out to where one sees everything.
  { id: 'to-edge', wide: 6, paint: earth, points: [[0, 92], [-4, 122], [8, 152], [2, 184], [-2, 204]] },
  // Up to the last snow and the cableway.
  { id: 'to-rocks', wide: 7, steep: 14, paint: earth, points: [[70, -190], [72, -218], [60, -246], [84, -272], [122, -292], [160, -316], [204, -322], [238, -302], [252, -270], [256, -244]] },
]
