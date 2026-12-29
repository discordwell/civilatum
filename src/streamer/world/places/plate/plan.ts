import type { Cloth } from './rooms'

// Where everything stands on the plate, in metres of the map.

export const NORTH = Math.PI / 2
export const START = { x: 0, z: 268, yaw: NORTH } as const
/** The middle of its row, read from the south. */
export const TITLE = { x: 6, z: 246 } as const
export const SEA: Cloth = { id: 'plate.water', x0: -60, x1: 10, z0: 210.5, z1: 218.5 }
export const PAD = { x: 12, z: 196 } as const
export const WALL = { x: 24, z: 218 } as const
export const STAIRS = { x0: -30, x1: -14, z: 226, wide: 5, steps: 10 } as const
export const TOWN = { x: -35, z: 248, r: 20 } as const
/** The house fronts stand on a circle, each across it; bump the first and roll along outside while they fall. */
export const HOUSES_AT = Array.from({ length: 11 }, (_, i) => {
  const a = ((41 + i * 17.5) * Math.PI) / 180
  // Its front looks back along the way they fall.
  return { x: TOWN.x + Math.cos(a) * TOWN.r, z: TOWN.z + Math.sin(a) * TOWN.r, yaw: Math.atan2(Math.cos(a), Math.sin(a)) }
})
