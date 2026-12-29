import type { State, Wheel, World } from '../types'
import { DT, clamp } from './tuning'

// The cheese swims: as deep as its middle, and as easily turned as a log.

/** How far its lowest point is below the water when it swims. */
export const DRAFT = 1.05

/** The height of the water at this point, or null where there is none. Rivers and ponds go before the sea. */
export function waterAt(w: World, x: number, z: number): number | null {
  for (const p of w.waters) if (p.inside(x, z)) return p.y
  return w.map.sea
}

/** The current here, in metres a second. */
export function flowAt(w: World, x: number, z: number): readonly [number, number] {
  for (const p of w.waters) if (p.inside(x, z)) return p.flow?.(x, z) ?? [0, 0]
  return [0, 0]
}

/** Lifts it as water does. True while it swims: its feet are off the ground. */
export function swim(w: World, _s: State, r: Wheel, ground: number): boolean {
  const y = waterAt(w, r.at[0], r.at[2])
  const deep = y === null ? 0 : y - r.at[1]
  r.wet += (clamp(deep / DRAFT) - r.wet) * 0.2
  if (r.wet < 0.01) r.wet = 0
  if (y === null || y - DRAFT <= ground || deep < DRAFT * 0.6) return false
  r.vy += ((deep - DRAFT) * 38 - r.vy * 5) * DT
  r.at = [r.at[0], Math.max(ground, r.at[1] + r.vy * DT), r.at[2]]
  return true
}
