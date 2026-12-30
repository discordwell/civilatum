import { atIn, mix3, type V3 } from '../../../deadwatch/ending/mesh'
import { onTop } from '../../isle/lines'
import type { State } from '../../types'
import { canopyFrame } from './desert'
import type { FamilyMe } from './family'
import { STOPS } from './line'
import { CANOPY } from './station'
import { frameOf, MATTRESS } from './tower'

// The roof of the filling station, second piece of the line of this place (line.ts): a strip leads round over it to where the family is going to stand, and there he waits for them.

/** The strip on it ends near its edge, right where they are going to stand; when they do it rolls out over the gap and onto the mattress. */
export const ROLL = { x: -1.3, z: -4.9, rest: 9 }
/** The gravel up there lets nobody go faster. */
export const GRAVEL = 4.2
/** They stand beside it and wait. */
export const waits = (s: State): boolean => {
  const f = s.cast.family as FamilyMe | undefined
  return !!f && Math.abs(f.v) < 0.5 && Math.hypot(f.at[0] - STOPS.canopy[0], f.at[2] - STOPS.canopy[1]) < 2.2
}
/** The strip: over the roof, and as far over to them as it has rolled out. */
export function overRoof(s: State, out: number): V3[] {
  const y = CANOPY.top + 0.03, f = s.cast.family as FamilyMe | undefined
  const lies = onTop(canopyFrame, [[-8.2, 0.9], [-5.4, 0.6], [-3, -0.6], [-1.7, -2.4], [ROLL.x, ROLL.z + 0.2]], y)
  if (out < 0.02 || !f) return lies
  const edge = atIn(canopyFrame, [ROLL.x, y, -CANOPY.wide / 2 + 0.06]), over = atIn(frameOf(f), [MATTRESS.x + 0.2, MATTRESS.top + 0.02, MATTRESS.z + 1.3])
  return out < 0.5 ? [...lies, mix3(lies.at(-1)!, edge, out * 2)] : [...lies, edge, mix3(edge, over, out * 2 - 1)]
}
