import type { Place } from '../types'
import { hills, rise } from './noise'

/** How far a point is inside a place's ground, in metres: a rectangle with round corners and a wandering edge, `less` smaller than its own. */
export function patch(p: Pick<Place, 'x' | 'z' | 'rx' | 'rz'>, x: number, z: number, less = 6, wild = 7): number {
  const round = 26
  const [dx, dz] = [Math.abs(x - p.x) - (p.rx - less - round), Math.abs(z - p.z) - (p.rz - less - round)]
  const out = Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz)) - round
  return hills(x / 17, z / 17, 11) * wild + hills(x / 7, z / 7, 12) * wild * 0.3 - wild - out
}

/** 0 where the ring road rules and 1 where a place may do as it likes: within 182 m of the island's middle all is the ring's. */
export const beyond = (x: number, z: number): number => rise(181, 192, Math.hypot(x, z))
