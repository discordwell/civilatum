import type { V3 } from '../../types'

// What lies under the map: boxes nobody was meant to see. Where in the picture they are is as in the plan of the island, right
// below the plate; in the numbers they are a mile up, where there is neither land nor sea nor sky, and nobody can tell.

export const DEEP = 1600
/** The hole in the ground: a point of the land's grid that is not there. */
export const HOLE = { x: 38, z: 186 } as const
/** Lower than this under the boxes he has fallen off them. */
export const LOST = DEEP - 16
/** The same for whom somebody looks after: half a second more. */
export const LATE = DEEP - 30

/** `sign`: where its name stands, if that is not over its middle. */
export interface Box { id: string; at: V3; half: V3; name?: string; sign?: V3 }
const floor = (id: string, x0: number, x1: number, z0: number, z1: number, y: number, name?: string): Box =>
  ({ id, at: [(x0 + x1) / 2, DEEP + y - 0.5, (z0 + z1) / 2], half: [(x1 - x0) / 2, 0.5, (z1 - z0) / 2], name })
const thing = (id: string, x: number, z: number, w: number, h: number, d: number, name?: string): Box =>
  ({ id, at: [x, DEEP + h / 2, z], half: [w / 2, h / 2, d / 2], name })

export const LAST: Box = { ...floor('last', -37, -29, 227, 235, 1.5, 'hat??'), sign: [-33, DEEP + 2.6, 226.6] }
export const BOXES: readonly Box[] = [
  { ...floor('landing', 26, 50, 176, 196, 0, 'floor_final'), sign: [45.5, DEEP + 0.9, 195.4] },
  floor('street', 35, 41, 196, 218, 0),
  floor('yard', 15, 45, 218, 244, 0),
  floor('step-1', 6, 11, 228.5, 233.5, 0.5),
  floor('step-2', -1, 4, 228.5, 233.5, 1),
  floor('step-3', -8, -3, 228.5, 233.5, 1.5),
  floor('ledge-1', -15.75, -10, 230, 232, 1.5),
  floor('ledge-2', -28.6, -20.25, 230, 232, 1.5),
  LAST,
  thing('post-1', 36.6, 201, 1, 5, 1), thing('post-2', 39.4, 207, 1, 5, 1), thing('post-3', 36.6, 213, 1, 5, 1),
  thing('wall', 48.5, 186, 1, 6, 12, 'wall_02'),
  thing('tree-1', 40, 226, 1.4, 6, 1.4, 'tree (1)'), thing('tree-2', 36, 238, 1.4, 6, 1.4, 'tree (2)'), thing('tree-3', 21, 223, 1.4, 3.2, 1.4),
  thing('secret', 24, 239, 3, 2.4, 3, 'do not touch'),
  // Beside the way, and nothing is to be had there. Somebody likes to sit on them.
  floor('bed', 19, 34, 202.5, 215.5, 0),
  floor('beside-1', 45, 54, 204, 213, 0, 'floor_final2'),
  floor('beside-2', -3, 6, 239.5, 247, 0.5, 'untitled'),
  floor('beside-3', -13, 1, 215, 221.5, 1.5, 'asdf'),
  floor('beside-4', -20, -11, 238.5, 246, 1.5),
  floor('beside-5', -28.5, -20, 223.6, 225.2, 1.5, 'shelf (old)'),
]
/** Those one can roll on. */
export const FLOORS: readonly Box[] = BOXES.filter((b) => b.half[1] < 1)
