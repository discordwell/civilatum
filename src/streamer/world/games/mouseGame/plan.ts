import type { V3 } from '../../types'
import { TOP } from '../../places/plate/ground'

// Where everything is in MOUSE GAME (1). It lies on the island's plate and on 152 m of bare floor west of it.

export type Kind = 'delete' | 'paste' | 'select' | 'drag'
/** Which thing a pointer can do is the round's: the first four in this order, then by the dice, a tenth faster each time. */
export const kindOf = (level: number): Kind => (['delete', 'paste', 'select', 'drag'] as const)[level] ?? (['paste', 'select', 'drag'] as const)[(level * 7 + 1) % 3]
export const paceOf = (level: number): number => 1.1 ** Math.max(0, level - 3)

export const MID = 235
export const EDGE = { west: -216, east: 64, north: 191, south: 279 } as const
export const CAR = { x: -198, z: MID, yaw: 0 } as const
export const TITLE: V3 = [CAR.x + 26, TOP, MID + 7]

/** The course after the car is gone: a ramp up, steps down, a strip of blue with something in it, a run, and a gap. */
export const RAMP = { from: -40, to: -30, high: 1.2, wide: 5, end: -18 } as const
export const STEPS = [-18, -15, -12, -9] as const
export const BLUE = { x0: -6, x1: 4 } as const
export const BITE = -1.2
export const GAP = { from: 22, to: 30.5 } as const
/** The green thing is afraid, and hops off as he comes; at the last one there is no way left. */
export const GREEN = [36, 44, 50] as const
