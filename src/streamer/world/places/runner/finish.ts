import { add, mul, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { LONG, on } from './line'

// Behind the last thread of the rug: where the washing hangs between two rulers (rival/wash.ts), and the duck sits down (duck.ts).

/** So far behind the last thread, from where to where across, and how high: so low that he has to go through it, and so near that one reads it before. It had hung over everybody's head, and of five who had never seen it nobody
 * knew that it was his time (2026-12-31). */
export const LINE = { far: 14.5, left: -6.8, right: 6.8, high: 7.1 } as const
const end = on(LONG)
export const AHEAD: V3 = [Math.cos(end.yaw), 0, -Math.sin(end.yaw)], RIGHT: V3 = [Math.sin(end.yaw), 0, Math.cos(end.yaw)]
/** So far behind the last thread, so far to the right, and up from there. */
export const behind = (far: number, right: number, up = 0): V3 => add(add([end.x, end.y + up, end.z], AHEAD, far), RIGHT, right)
/** And back: how far behind it a point is, and how far to the right. */
export const beyond = ([x, , z]: V3): { far: number; right: number } => ({ far: (x - end.x) * AHEAD[0] + (z - end.z) * AHEAD[2], right: (x - end.x) * RIGHT[0] + (z - end.z) * RIGHT[2] })
/** As whoever comes sees it: x to his right, z towards him. */
export const FACE: Pick<Frame, 'x' | 'y' | 'z'> = { x: RIGHT, y: [0, 1, 0], z: mul(AHEAD, -1) }
