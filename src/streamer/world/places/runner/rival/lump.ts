import { cross, sub, unit } from '../../../../deadwatch/ending/mesh'
import { STUFF, type RGB, type Sink, type V3 } from '../../../types'
import { LONG, point } from '../line'
import { ragAt } from '../rug'
import { patch } from '../skin'

// Whoever pushes the cardboard along is under the rug. One sees a lump that runs down the road, and the stick that comes out of it.

const R = 1.05, HIGH = 0.55, RINGS = 5, ROUND = 12
const DARK: RGB = [0.13, 0.09, 0.12]
/** Returns where the stick comes out. */
export function lump(s: Sink, along: number, u: number, tick: number, pace: number): V3 {
  // It works hard: up and down with each step.
  const high = HIGH * (1 + 0.1 * Math.sin(tick * 0.5) * Math.min(1, pace / 6)), long = R * (1 + pace * 0.028)
  const at = (r: number, a: number): V3 => {
    const x = Math.cos(a) * r * long, k = Math.cos(Math.min(1, r) * Math.PI) * 0.5 + 0.5
    return point(Math.max(0.05, Math.min(LONG - 0.05, along + x)), u + Math.sin(a) * r * R, 0.015 + high * k)
  }
  const p = Array.from({ length: RINGS + 1 }, (_, i) => Array.from({ length: ROUND }, (_, k) => at(i / RINGS, (k / ROUND) * 2 * Math.PI)))
  // Which way it looks there: across its neighbours.
  const n = p.map((ring, i) => ring.map((_, k): V3 => {
    const [a, b] = [p[Math.min(RINGS, i + 1)]![k]!, i ? p[i - 1]![k]! : p[1]![(k + ROUND / 2) % ROUND]!], [c, d] = [p[i || 1]![(k + 1) % ROUND]!, p[i || 1]![(k + ROUND - 1) % ROUND]!]
    const m = unit(cross(sub(a, b), sub(c, d)))
    return m[1] < 0 ? [-m[0], -m[1], -m[2]] : m
  }))
  for (let i = 1; i <= RINGS; i++) for (let k = 0; k < ROUND; k++) {
    const m = (k + 1) % ROUND, r = (i - 0.5) / RINGS, c = ragAt(along + Math.cos(((k + 0.5) / ROUND) * 2 * Math.PI) * r * long)
    patch(s, [p[i - 1]![k]!, p[i]![k]!, p[i]![m]!, p[i - 1]![m]!], [n[i - 1]![k]!, n[i]![k]!, n[i]![m]!, n[i - 1]![m]!], c, STUFF.cloth)
  }
  // The hole it comes out of.
  const top = p[0]![0]!
  for (let k = 0; k < 8; k++) {
    const [a, b] = [(k / 8) * 2 * Math.PI, ((k + 1) / 8) * 2 * Math.PI], up: V3 = [0, 1, 0], o = (e: number): V3 => [top[0] + Math.cos(e) * 0.17, top[1] + 0.012, top[2] + Math.sin(e) * 0.17]
    s.room(3)
    for (const q of [top, o(b), o(a)]) s.corner(q[0], q === top ? top[1] + 0.012 : q[1], q[2], ...up, DARK, STUFF.matt)
  }
  return [top[0], top[1] - 0.15, top[2]]
}
