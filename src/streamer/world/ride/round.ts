import type { State, V3, World } from '../types'
import { past, sightOf } from './sight'
import { clamp, wrap } from './tuning'

// The straight way from an eye before him to one behind him goes over his head or through his face: then it goes round him. For whatever lends an eye (lent.ts) and for where he hangs by his paws (show.ts).

/** The straight way comes so near to him, as a part of how far off the nearer one is. */
const OVER_HIM = 0.6
/** How far round him, and how much farther from him it begins. */
export interface Round { turn: number; far: number }
/** From `a` to `b` round `him`, by the side on which one sees him. Null: straight on, for it is far enough from him; but `always` it goes round. */
export function round(w: World, s: State, him: V3, a: V3, b: V3, always: true): Round
export function round(w: World, s: State, him: V3, a: V3, b: V3): Round | null
export function round(w: World, s: State, him: V3, a: V3, b: V3, always = false): Round | null {
  const [p, q, d] = [[a[0] - him[0], a[2] - him[2]], [b[0] - him[0], b[2] - him[2]], [b[0] - a[0], b[2] - a[2]]] as const, [m, n] = [Math.hypot(...p), Math.hypot(...q)]
  const u = clamp(-(p[0] * d[0] + p[1] * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1))
  if (!always && Math.hypot(p[0] + d[0] * u, p[1] + d[1] * u) > OVER_HIM * Math.min(m, n)) return null
  const to = Math.atan2(q[1], q[0]), near = wrap(Math.atan2(p[1], p[0]) - to), other = near - (near > 0 ? 2 : -2) * Math.PI
  const seen = (turn: number): number => past(sightOf(w, s), [him[0], him[1] + 2.3, him[2]], [him[0] + Math.cos(to + turn / 2) * (m + n) / 2, (a[1] + b[1]) / 2, him[2] + Math.sin(to + turn / 2) * (m + n) / 2])
  return { turn: seen(near) >= seen(other) - 0.1 ? near : other, far: m - n }
}
/** Where it is then: `k` 1 at the beginning, and 0 where it goes `to`; `up` higher at the beginning. */
export const around = (to: V3, him: V3, up: number, { turn, far }: Round, k: number): V3 => {
  const [x, z] = [to[0] - him[0], to[2] - him[2]], a = Math.atan2(z, x) + turn * k, r = Math.hypot(x, z) + far * k
  return [him[0] + Math.cos(a) * r, to[1] + up * k, him[2] + Math.sin(a) * r]
}
