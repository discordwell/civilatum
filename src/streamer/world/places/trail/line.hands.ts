import { atIn, type V3 } from '../../../deadwatch/ending/mesh'
import { playing } from '../../isle/lines'
import type { Goal } from '../../isle/lines/hands'
import type { Spot, State, World } from '../../types'
import { HILL, TRACK } from './ground'
import { BLANKET, BOARD, halted, HAY, jetty, line$, next, riverOf, roof, ROW } from './line'
import { logAt, LOGS, raftAt } from './logs'
import { LIFT, rim } from './watertower'

// Where somebody wants to go who rides the line of this place: for isle/lines/lines.check.ts.

export const trailNames = ['platform', 'first wagon', 'second wagon', 'last wagon', 'hay', 'oxen', 'raft', 'logs', 'tower'] as const
export const trailStart: Spot = { at: [HILL.x, 12.6, HILL.z - 4], yaw: -Math.PI / 2 }
export const trailBack = (got: number): Spot => (got >= 8 ? { at: [jetty[0], 3, jetty[2] + 5], yaw: Math.PI / 2 } : got === 7 ? { at: [-179.5, 6.6, ROW.z], yaw: Math.PI } : got === 6 ? { at: [BOARD.x, 6.6, HAY.z + BOARD.from + 3], yaw: Math.PI / 2 }
  : { at: [BLANKET.at[0] + 5, 4.8, BLANKET.at[2]], yaw: Math.PI })
const END = HILL.z + TRACK.rz - 1.1
interface Train { v: number; f: { o: V3; x: V3 }[]; on: number }
export function trailGoal(s: State, w: World): Goal | null {
  const l = line$(s), p = s.ride.at
  const y = (x: number, z: number): V3 => [x, w.solid.under(x, 30, z)?.y ?? 0, z]
  if (!l || !playing(l)) {
    // From the ground: out on the jetty if it goes on from there, else up the hill to the platform.
    if (l?.off && l.got >= 8) {
      const out = Math.abs(p[0] - jetty[0]) < 1.2 && p[2] < jetty[2] + 1.5
      return out && p[1] > 0.2 ? { to: riverOf(s) ? raftAt(riverOf(s)!).o : jetty, most: 4 } : { to: y(jetty[0], jetty[2] + (Math.hypot(p[0] - jetty[0], p[2] - jetty[2] - 4) < 2.5 ? -4 : 4)) }
    }
    // Off the raft: up the oxen from the other end. Off an ox: up the board to the hay.
    if (l?.off && l.got === 7) return Math.abs(p[2] - ROW.z) < 1.2 && p[0] < -181.5 && p[0] > -195 ? { to: [ROW.x, 8, ROW.z], most: 5 } : { to: y(-179.5, Math.abs(p[0] + 179.5) < 2.5 ? ROW.z : ROW.z + 0.5) }
    if (l?.off && l.got === 6) {
      const k = p[2] < ROW.z ? -1 : 1, far = (p[2] - HAY.z) * k
      if (Math.abs(p[0] - BOARD.x) < 1 && far < BOARD.from + 2) return { to: [BOARD.x, 8, HAY.z], most: 4 }
      return { to: y(BOARD.x, HAY.z + k * (BOARD.from + (Math.hypot(p[0] - BOARD.x, far - BOARD.from - 3.5) < 2 ? -2 : 3.5))), most: 5 }
    }
    // Beyond the track lies the blanket.
    if (l?.off && p[2] > HILL.z + 18) return { to: BLANKET.at, most: 5 }
    if (Math.abs(p[0] - HILL.x) < 1.6 && p[2] > HILL.z - 7 && p[2] < HILL.z + 11) return { to: [HILL.x, 12, HILL.z + 16], most: 5 }
    return { to: y(HILL.x, HILL.z - 1), most: 6 }
  }
  const step = l.on >= 0 ? l.on : Math.max(0, l.got - 1)
  const t = s.cast['trail.train'] as Train | undefined
  switch (step) {
    case 0: {
      const under = !!t && t.v < 0.5 && [1, 2].some((k) => !!t.f[k] && Math.hypot(t.f[k]!.o[0] - HILL.x, t.f[k]!.o[2] - HILL.z - TRACK.rz) < 1.5)
      return under ? { to: [HILL.x, 12, END + 4], waits: true, most: 4 } : { to: [HILL.x, 12, END - 3], stop: true, most: 4 }
    }
    case 1: case 2: {
      const k = step - 1, a = roof(s, k), b = roof(s, k + 1)
      if (!a || !b) return null
      return { to: b[1]!, waits: true, most: 6, leap: { edge: a[2]!, way: way(a[1]!, a[2]!), high: 0.1 } }
    }
    case 3: {
      const mid = roof(s, 2)?.[1]
      return halted(s) ? { to: [HAY.x, 8, HAY.z], waits: true, most: 3 } : mid ? { to: mid, stop: true, most: 2 } : null
    }
    case 4: return { to: [ROW.x - 5 * ROW.gap, 8, ROW.z], waits: true, most: 3.5 }
    case 5: return { to: [Math.min(ROW.x, p[0] + 5), 8, ROW.z], most: 3.5 }
    case 6: {
      const r = riverOf(s)
      if (!r) return null
      const f = logAt(r, 0).f
      const head = atIn(f, [-LOGS[0]!.long, 0, 0]), tail = atIn(f, [LOGS[0]!.long, 0, 0]), first = head[0] < tail[0] ? head : tail
      return { to: Math.hypot(p[0] - first[0], p[2] - first[2]) < 4 ? f.o : first, waits: true, most: 4 }
    }
    case 7: {
      const r = riverOf(s)
      if (!r) return null
      const i = LOGS.findIndex((_, k) => Math.abs(logAt(r, k).f.o[0] - p[0]) < LOGS[k]!.long + 0.6)
      const to = next(s)!
      if (i < 0) return { to }
      const f = logAt(r, i).f, end = atIn(f, [LOGS[i]!.long * (f.x[0] > 0 ? 1 : -1), 0, 0])
      return { to: Math.hypot(end[0] - p[0], end[2] - p[2]) > 2.4 ? end : to, most: 5, leap: { edge: end, way: way(p, end), high: 0.05 } }
    }
    default: return { to: s.rail?.id === LIFT.id ? rim.o : atIn(rim, [0, 0, 0]), stop: true }
  }
}
const way = (a: V3, b: V3): readonly [number, number] => {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
  return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]
}
