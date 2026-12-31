import { add, cross, hex, sub, unit } from '../../../deadwatch/ending/mesh'
import { diceOf, hash } from '../../land/noise'
import { STUFF, type RGB, type Sink, type V3 } from '../../types'
import { BEAT, HALF, LIPS, LONG, on, point } from './line'
import { patch } from './skin'

// A rag rug out of a long hall, woven from whatever was torn up for it. Somebody has thrown it away, and it has unrolled itself down the hill. Its wide light stripes lie one turn of the
// cheese apart: on them it goes thunk.

const REDS = [0xc53a2a, 0xa92c28, 0xd9573a, 0xb8432f, 0xd06a4e].map(hex), OTHERS = [0xe0a23c, 0x2f6f78, 0xeed9b0, 0x37415f, 0xd98a7a, 0x8a3040, 0xc9c0a8, 0x3f8a84].map(hex)
const CREAM = hex(0xfbeed2), DARK = hex(0x3a2434), HEM = hex(0x7a2630)

interface Strip { from: number; to: number; c: RGB }
/** From one end to the other: each strip so wide, in its own colour. */
const STRIPS: readonly Strip[] = (() => {
  const dice = diceOf('runner.rug'), out: Strip[] = []
  const lay = (to: number, c: RGB): void => { const from = out.at(-1)?.to ?? 0; if (to > from + 0.01) out.push({ from, to, c }) }
  let was = -1
  for (let n = 1; (n - 1) * BEAT < LONG; n++) {
    const end = Math.min(LONG, n * BEAT), band = end - 0.95
    for (let s = (n - 1) * BEAT; s < band - 0.05;) {
      const wide = 0.22 + dice() ** 2 * 0.85, red = dice() < 0.62
      let k = Math.floor(dice() * (red ? REDS : OTHERS).length)
      if (!red && k === was) k = (k + 1) % OTHERS.length
      was = red ? -1 : k
      s = band - s - wide < 0.25 ? band : s + wide
      lay(s, (red ? REDS : OTHERS)[k]!)
    }
    lay(band + 0.14, DARK)
    lay(end - 0.14, CREAM)
    lay(end, DARK)
  }
  return out
})()
/** What colour it is so far down. */
export const ragAt = (s: number): RGB => STRIPS.find((r) => s < r.to)?.c ?? DARK
const ACROSS = [-HALF, -3.05, -2.5, -1.85, -1.1, 0, 1.1, 1.85, 2.5, 3.05, HALF]
/** What one sees is as round as the wall is; and the hem is a hand wide. */
const FINE = [-HALF, -3.1, ...Array.from({ length: 16 }, (_, i) => -2.8 + (i * 5.6) / 15), 3.1, HALF]

/** Which way it looks there; at an edge one flies from, as the side of it one is on: -1 before it, 1 behind it. */
function wayAt(s: number, u: number, side: number): V3 {
  const lip = LIPS.some((l) => Math.abs(l - s) < 0.31)
  const [a, b] = lip ? (side < 0 ? [s - 0.3, s - 1e-4] : [s + 1e-4, s + 0.3]) : [s - 0.25, s + 0.25]
  const n = unit(cross(sub(point(s, u + 0.2), point(s, u - 0.2)), sub(point(b, u), point(a, u))))
  return n[1] < 0 ? [-n[0], -n[1], -n[2]] : n
}

/** `fine`: as one sees it. Else as one rides on it, a step every half metre. */
export function rug(s: Sink, fine: boolean): void {
  const all = fine ? FINE : ACROSS, half = (all.length - 1) / 2
  const row = (at: number, side: number): { p: V3[]; n: V3[] } => ({ p: all.map((u) => point(at + side * 1e-5, u)), n: fine ? all.map((u) => wayAt(at, u, side)) : all.map((): V3 => [0, 1, 0]) })
  for (const [i, { from, to, c }] of STRIPS.entries()) {
    const parts = Math.max(1, Math.ceil((to - from) / 0.5))
    for (let k = 0; k < parts; k++) {
      const [s0, s1] = [from + ((to - from) * k) / parts, from + ((to - from) * (k + 1)) / parts]
      const [a, b] = [row(s0, 1), row(s1, -1)]
      for (let j = 1; j < all.length; j++) {
        // Rags are never of one colour: each hand's breadth a little lighter or darker, and the middle is worn.
        const middle = 1 - Math.abs(j - 0.5 - half) / half, light = 0.93 + hash(i, (fine ? Math.floor(j / 2) : j) * 7 + k, 71) * 0.12 + middle * 0.05
        const t: RGB = j === 1 || j === all.length - 1 ? HEM : [c[0] * light, c[1] * light, c[2] * light]
        patch(s, [a.p[j - 1]!, a.p[j]!, b.p[j]!, b.p[j - 1]!], [a.n[j - 1]!, a.n[j]!, b.n[j]!, b.n[j - 1]!], t, STUFF.cloth)
      }
      if (!fine) continue
      // Its edges are as thick as a finger, and hang down to the ground.
      for (const [j, side] of [[0, -1], [all.length - 1, 1]] as const) {
        const { yaw } = on((s0 + s1) / 2), n: V3 = [Math.sin(yaw) * side, 0.15, Math.cos(yaw) * side], down: V3 = [n[0] * 0.05, -0.55, n[2] * 0.05]
        patch(s, [a.p[j]!, b.p[j]!, add(b.p[j]!, down), add(a.p[j]!, down)], [n, n, n, n], [HEM[0] * 0.8, HEM[1] * 0.8, HEM[2] * 0.8], STUFF.cloth)
      }
    }
  }
  if (fine) for (const [at, way] of [[0, -1], [LONG, 1]] as const) fringe(s, at, way)
}

/** Tassels at both ends, as thick as two fingers, each with a knot. Single threads were a comb from ten metres away, and looked like something broken. */
function fringe(s: Sink, at: number, way: number): void {
  const { yaw } = on(at), n = 15, wide = (2 * HALF - 0.1) / n
  for (let i = 0; i < n; i++) {
    const u = -HALF + 0.05 + (i + 0.5) * wide, long = 0.62 + hash(i, 3, 72) * 0.16, bent = (hash(i, 5, 72) - 0.5) * 0.22
    const foot = point(at, u, 0.02), ahead: V3 = [Math.cos(yaw) * way, 0, -Math.sin(yaw) * way], side: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
    // How far out, how broad and how high it is there: a neck, the knot, and below that it spreads and lies flat.
    const rows = [[0, 0.3, 0.03], [0.1, 0.17, 0.05], [0.17, 0.26, 0.1], [0.26, 0.18, 0.06], [0.55, 0.36, 0.055], [1, 0.45, 0.012]] as const
    const p = (j: number, k: number): readonly [V3, V3] => {
      const [out, broad, high] = rows[j]!, w = k * broad * wide
      return [add(add(add(foot, ahead, out * long), side, w + bent * out * out), [0, 1, 0], high * (1 - k * k * 0.95) - 0.05 * out), unit([side[0] * k * 0.9, 1, side[2] * k * 0.9])]
    }
    for (let j = 0; j + 1 < rows.length; j++) for (const [k, l] of [[-1, 0], [0, 1]] as const) {
      const q = [p(j, k), p(j, l), p(j + 1, l), p(j + 1, k)]
      patch(s, [q[0]![0], q[1]![0], q[2]![0], q[3]![0]], [q[0]![1], q[1]![1], q[2]![1], q[3]![1]], j === 1 || j === 2 ? HEM : CREAM, STUFF.cloth)
    }
  }
}
