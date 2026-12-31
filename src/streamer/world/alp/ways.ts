import type { Paint, Road } from '../types'

// The paths. The round goes once round everything; the others belong to nobody else. What a place has for itself it lays itself.

const earth: Paint = { floor: 'dirt', tint: [0.62, 0.5, 0.38] }
/** Clockwise on the map: out of the yard past the garden, up along the brook, over the high meadow, along the wood, down past the tree and the hens. */
const ROUND: Road = {
  id: 'round', wide: 9, loop: true, main: true, paint: earth,
  points: [
    [0, 92], [44, 98], [82, 122], [92, 158], [140, 176], [196, 160], [228, 122], [238, 82], [232, 50], [214, 20], [196, -6], [184, -36], [176, -66], [150, -88], [136, -112], [138, -138], [140, -164], [110, -182],
    [70, -190], [28, -194], [-20, -192], [-66, -184], [-112, -178], [-156, -170], [-196, -152], [-226, -122], [-240, -86], [-238, -50], [-240, -16], [-248, 18], [-240, 52], [-226, 84], [-222, 116], [-200, 150],
    [-152, 168], [-104, 158], [-76, 128], [-44, 102],
  ],
}
export const ROADS: readonly Road[] = [
  ROUND,
  // Past the hut, on its sunny side: the shortest way down, and the fastest.
  { id: 'short', wide: 6.5, steep: 17, paint: earth, points: [[28, -194], [34, -166], [20, -136], [36, -106], [62, -78], [70, -44], [66, -6], [62, 34], [44, 70], [24, 88]] },
  // Out to where one sees everything.
  { id: 'to-edge', wide: 6, paint: earth, points: [[0, 92], [-4, 122], [8, 152], [2, 184], [-2, 204]] },
  // Up to the last snow and the cableway.
  { id: 'to-rocks', wide: 7, steep: 14, paint: earth, points: [[70, -190], [72, -218], [60, -246], [84, -272], [122, -292], [160, -316], [204, -322], [238, -302], [252, -270], [256, -244]] },
]
