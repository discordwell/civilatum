import type { Road, V3 } from '../types'

// The roads that belong to no place. The numbers are those of units/world/sheets/island.md: six folders, the toys and the
// long hill stand by them.

/** The ring, every 40 m from the plate's crossing on, clockwise on the map: x, z and height. */
export const RING: readonly V3[] = ([
  [0, 170, 4], [-40, 167, 4], [-79, 157, 5], [-111, 134, 6], [-137, 104, 7], [-156, 68, 8], [-168, 31, 7], [-168, -9, 10], [-159, -48, 13], [-145, -86, 14],
  [-123, -119, 12], [-95, -147, 10], [-60, -166, 7], [-20, -171, 5], [20, -168, 5], [59, -161, 5], [96, -147, 7], [124, -119, 8], [145, -85, 12],
  [160, -48, 13], [170, -9, 7], [171, 31, 5], [157, 68, 7], [134, 101, 7], [108, 132, 6], [77, 156, 5], [40, 169, 4],
] as const).map(([x, z, y]): V3 => [x, y, z])
/** At the foot of the long hill half of it belongs to ten pins. */
const ring: Road = { id: 'ring', wide: 8, wides: RING.map((_, i) => ({ 20: 12, 21: 16 })[i] ?? 8), loop: true, points: RING }

export const FOOT = 98
const foot: Road = { id: 'foot', wide: 7, loop: true, points: Array.from({ length: 20 }, (_, i): V3 => {
  const a = (i * Math.PI) / 10
  return [Math.cos(a) * FOOT, 7, Math.sin(a) * FOOT]
}) }

/** From the Heap's foot at so many degrees, with a bend, over the ring and on to where a place begins. */
const spoke = (id: string, a: number, bend: number, ...on: Road['points']): Road => {
  const [x, z] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
  return { id, wide: 6.4, steep: 10, points: [[x * FOOT, z * FOOT], [x * 130 - z * bend, z * 130 + x * bend], ...on] }
}

export const ROADS: readonly Road[] = [ring, foot,
  { ...spoke('to-plate', 90, 9, [0, 170], [0, 181], [0, 4, 193]), wides: [6.4, 6.4, 7, 8, 8] },
  // Down the main street, which bends to the right, and into the shed at its end (places/trail/ground.ts).
  { ...spoke('to-trail', 153, -12, [-151.5, 77.5], [-161, 82], [-172.2, 87.6], [-179.7, 88.9], [-188, 89], [-193.8, 89.9], [-203.6, 92.2]), wides: [6.4, 6.4, 7, 8, 12, 12, 9, 6, 5.4],
    paint: (x) => (x < -165 ? { floor: 'dirt' } : { floor: 'road' }) },
  { ...spoke('to-exit', 218, 10, [-132.5, -105], [-142, -112]), wides: [6.4, 6.4, 8, 10] },
  spoke('to-coast', 270, -10, [0, -170], [0, -181], [0, 6.4, -192], [-1, 2.6, -211], [-2, 2.1, -218]),
  { ...spoke('to-flips', 322, 12, [133, -106], [140, -109], [146, 8, -114]), wides: [6.4, 6.4, 7, 9, 10] },
  spoke('to-rally', 27, -9, [151, 77.5], [161, 82], [177, 6, 89]),
  // The way of the paper balls, from the Heap over the ring to the sea.
  { id: 'gully', wide: 7, dish: 1.3, steep: 9, bridge: false, paint: { floor: 'dirt', tint: [0.8, 0.68, 0.5] },
    points: [[-97, -18], [-128, -24], [-164, -29], [-205, -34], [-262, -47], [-308, 0.8, -55]] }]
