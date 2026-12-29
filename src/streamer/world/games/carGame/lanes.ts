import type { Spot, V3 } from '../../types'

// The grey plate and the three lanes on it. In a lane `u` runs along it from 0 to 112 and `w` to the driver's right, from
// -14 to 14. The first goes east, the second back west, the third east again: the same corner of the map as on the island.

/** The plate: its middle, half its sides, and how high its top lies. */
export const PLATE = { x: 0, z: 235, rx: 64, rz: 44, top: 4 } as const
export const LANE = { long: 112, half: 14 } as const
/** Between two lanes stands a wall with the turn at its end, so many metres wide. */
export const TURN = 28

export interface Lane {
  n: number
  yaw: number
  /** A point in it, `y` over the plate. */
  at(u: number, w: number, y?: number): V3
  /** Where a point of the map lies in it. */
  uw(p: V3): readonly [u: number, w: number]
}
const lane = (n: number, east: boolean, z: number): Lane => {
  const way = east ? 1 : -1
  return {
    n, yaw: east ? 0 : Math.PI,
    at: (u, w, y = 0) => [way * (u - 56), PLATE.top + y, z + way * w],
    uw: ([x, , pz]) => [way * x + 56, way * (pz - z)],
  }
}
export const LANES: readonly Lane[] = [lane(0, true, 264), lane(1, false, 235), lane(2, true, 206)]
/** The lines of the walls between them. */
export const WALLS = [249.5, 220.5] as const

/** On which side of a lane the next one lies: to the left of the first, to the right of the second. */
export const turnOf = (n: number): 1 | -1 => (n === 1 ? 1 : -1)

/** Which lane a point is in, by the walls between them. */
export const laneAt = (z: number): number => (z > WALLS[0] ? 0 : z > WALLS[1] ? 1 : 2)
export const onPlate = ([x, , z]: V3, less = 0): boolean => Math.abs(x - PLATE.x) < PLATE.rx - less && Math.abs(z - PLATE.z) < PLATE.rz - less

export const START: Spot = { at: [-52, PLATE.top, 260], yaw: 0 }
