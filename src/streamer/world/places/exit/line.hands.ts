import { atIn, type V3 } from '../../../deadwatch/ending/mesh'
import { lineOf, playing } from '../../isle/lines'
import type { Goal } from '../../isle/lines/hands'
import type { Spot, State } from '../../types'
import { canopyFrame } from './desert'
import type { FamilyMe } from './family'
import { by, HIGH, YAW } from './ground'
import { board, deck, FROM, INTO, ridge, SPRING, STOPS, top } from './line'
import { frameOf, MATTRESS } from './tower'

// Where somebody wants to go who rides the line of this place: for isle/lines/lines.check.ts.

export const exitNames = ['billboard', 'canopy', 'mattress', 'tree house', 'wire', 'second wire', 'ridge', 'chair'] as const
const [sx, sz] = by(15, 12)
export const exitStart: Spot = { at: [sx, HIGH + 0.2, sz], yaw: YAW - 0.1 }
export const exitBack = (got: number): Spot => (got < 5 ? exitStart : { at: [SPRING.at[0] + 3.4, HIGH + 0.2, SPRING.at[2] - 3], yaw: Math.PI * 0.8 })
const on = (p: V3, x: number, z: number, r: number): boolean => Math.hypot(p[0] - x, p[2] - z) < r
export function exitGoal(s: State): Goal | null {
  const l = lineOf(s, 'exit'), f = s.cast.family as FamilyMe | undefined
  const p = s.ride.at
  if (!l || !playing(l)) {
    // From the ground: the spring if it goes on from there, else the billboard, from before its foot.
    if (l && l.off && l.got >= 5) return on(p, SPRING.at[0], SPRING.at[2], 9) || p[0] < -222 ? { to: SPRING.at, most: 5 } : { to: [-226, HIGH, -150] }
    const foot = atIn(board, [-3.5, 0, 0]), far = Math.hypot(p[0] - foot[0], p[2] - foot[2])
    const cos = (Math.cos(s.ride.yaw) * (board.x[0]) - Math.sin(s.ride.yaw) * board.x[2])
    const ahead = (p[0] - foot[0]) * board.x[0] + (p[2] - foot[2]) * board.x[2]
    if (ahead > -1 && ahead < 4 && cos > 0.6 && far < 4) return { to: atIn(board, [6, 0, 0]) }
    if (ahead > 0) return { to: ahead < 30 && Math.abs((p[0] - foot[0]) * board.z[0] + (p[2] - foot[2]) * board.z[2]) < 5 ? atIn(board, [-2, 0, -8]) : atIn(board, [-9, 0, -3]), most: 6 }
    return { to: far < 3 ? atIn(board, [6, 0, 0]) : foot, most: 5 }
  }
  const step = l.on >= 0 ? l.on : Math.max(0, l.got - 1)
  const car = f && frameOf(f)
  const bed = car && atIn(car, [MATTRESS.x, MATTRESS.top, MATTRESS.z])
  switch (step) {
    case 0: return { to: atIn(canopyFrame, [-4, 7, 0]) }
    case 1: {
      if (!f || !bed) return null
      const along = Math.max(-7.5, Math.min(7.5, (bed[0] - canopyFrame.o[0]) * canopyFrame.x[0] + (bed[2] - canopyFrame.o[2]) * canopyFrame.x[2]))
      const here = f.v < 0.4 && Math.hypot(f.at[0] - STOPS.canopy[0], f.at[2] - STOPS.canopy[1]) < 2.5
      const x = (p[0] - canopyFrame.o[0]) * canopyFrame.x[0] + (p[2] - canopyFrame.o[2]) * canopyFrame.x[2]
      const z = (p[0] - canopyFrame.o[0]) * canopyFrame.z[0] + (p[2] - canopyFrame.o[2]) * canopyFrame.z[2]
      if (!here || (Math.abs(x - along) > 2 && z < -1)) return { to: atIn(canopyFrame, [along, 7, 0.5]), stop: !here, most: 4 }
      return { to: bed, waits: true, leap: { edge: atIn(canopyFrame, [along, 7, -6]), way: [-canopyFrame.z[0], -canopyFrame.z[2]], high: 0 } }
    }
    case 2: {
      if (!f || !bed) return null
      const there = f.v < 0.4 && f.stood > 0
      return there ? { to: atIn(deck, [0.6, 0, -0.5]), waits: true, most: 3 } : { to: bed, stop: true, most: 1.5 }
    }
    case 3: return { to: Math.hypot(p[0] - FROM[0], p[2] - FROM[2]) < 1.35 ? [FROM[0], FROM[1], FROM[2] + 3] : FROM, waits: true, most: 3 }
    case 4: case 5: return { to: INTO }
    case 6: return { to: atIn(ridge, [0, 0, 5]), most: 4.5 }
    default: return { to: atIn(top, [0, 0, 0]), stop: true }
  }
}
