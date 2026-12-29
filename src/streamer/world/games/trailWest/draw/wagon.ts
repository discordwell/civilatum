import { atIn, box, cross, lerp, Sink, stamp, sub, unit, type Frame, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { at, block, lathe, line, sides } from '../../../../roll/props/kit'
import { REST } from '../../../ride/cars'
import type { Car } from '../../../types'
import { TINT } from '../course'

// The covered wagon of 1985: white canvas over a brown box, and in front of it a bench with a pile of books. Its canvas
// hangs over at both ends.

const LONG = [-5, 2.75] as const
const HOOPS = [-5, -3.6, -2.2, -0.8, 0.7, 2.75]
/** The canvas, at `u` from its left foot (-1) over the top (0) to the right one (1). */
const arch = (u: number): readonly [y: number, z: number] => {
  const a = u * 1.5
  return [2.62 + 2.42 * Math.cos(a) ** 0.8, 2.2 * Math.sin(a)]
}
/** Where he sits: on so many books that he sees over an ox. */
export const BENCH: V3 = [3.75, 5.45, -0.4]

const box0 = new Sink()
function crate(): Sink {
  if (box0.n) return box0
  const s = box0
  const f: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
  block(s, at(f, [-0.1, 1.9, 0]), [4.35, 0.62, 1.8], TINT.brown, 0.1)
  for (const side of sides) {
    box(s, at(f, [-0.1, 2.62, side * 1.86]), [4.5, 0.13, 0.12], TINT.yellow)
    box(s, at(f, [-0.1, 1.72, side * 1.86]), [4.45, 0.1, 0.1], TINT.yellow)
    for (const x of [-4.2, -1.4, 1.4, 4.1]) box(s, at(f, [x, 2.1, side * 1.9]), [0.12, 0.6, 0.1], TINT.yellow)
  }
  for (const x of [-2.88, 2.88]) line(s, f, [x, 1.2, -2.1], [x, 1.2, 2.1], 0.17, TINT.umber)
  // The bench, and the books on it.
  box(s, at(f, [3.7, 2.72, 0]), [0.75, 0.12, 1.5], TINT.yellow)
  const books: [RGB, number, number][] = [[TINT.red, 0.08, 0.1], [TINT.sky, -0.12, -0.05],
    [TINT.green, 0.05, 0.14], [TINT.rose, -0.03, -0.12], [TINT.purple, 0.1, 0.02],
    [TINT.yellow, -0.1, 0.1], [TINT.sky, 0.06, -0.08]]
  books.forEach(([c, turn, off], i) => {
    const y = 3 + i * 0.36
    block(s, at(f, [3.7, y, off - 0.4], turn * 2), [0.62, 0.17, 0.78], c, 0.04)
    box(s, at(f, [3.7, y, off - 0.4], turn * 2), [0.56, 0.1, 0.81], TINT.white)
  })
  return s
}
const wheel0 = new Sink()
function wheel(): Sink {
  if (wheel0.n) return wheel0
  const s = wheel0
  const f: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] }
  lathe(s, f, [[-0.13, 1.2], [0.13, 1.2, TINT.yellow], [0.13, 0.9], [-0.13, 0.9, TINT.yellow]], TINT.brown, 14, 0, 'loop')
  for (let i = 0; i < 3; i++) box(s, at(f, [0, 0, 0], (i * Math.PI) / 3), [1, 0.1, 0.09], TINT.yellow)
  lathe(s, f, [[-0.22, 0.27], [0.22, 0.27, TINT.red]], TINT.red, 6)
  return s
}

/** `sag`: how deep somebody sits in its canvas, `seat` metres from its middle. `eyes`: somebody is in there; he looks to a side, -1 to 1, and null is asleep. */
export function wagon(s: Sink, f: Frame, c: Car, sag: number, seat: number, eyes: number | null = null): void {
  stamp(s, crate(), f)
  c.wheels.forEach((w, i) => {
    const front = i < 2
    const hub: V3 = [front ? 2.88 : -2.88, 1.2 + (w.press - REST) * 0.7, i % 2 ? 2.12 : -2.12]
    stamp(s, wheel(), at(at(f, hub, front ? -c.steer * 0.55 : 0), [0, 0, 0], 0, 0, -w.turn))
  })
  const xs: number[] = []
  for (let i = 0; i <= 14; i++) xs.push(lerp(LONG[0], LONG[1], i / 14))
  const N = 12
  const p = (x: number, j: number): V3 => {
    const u = (j / N) * 2 - 1
    const [y, z] = arch(u)
    const dip = sag * Math.exp(-(((x - seat) / 1.7) ** 2)) * Math.max(0, 1 - u * u * 1.7)
    // Flared at both ends, as they are.
    const flare = 1 + 0.07 * Math.max(0, (Math.abs(x + 1.1) - 2.6) / 1.3)
    return atIn(f, [x, 2.62 + (y - 2.62) * flare - dip * 1.15, z * flare])
  }
  for (let i = 1; i < xs.length; i++) for (let j = 0; j < N; j++) {
    const [a, b, d, e] = [p(xs[i - 1]!, j), p(xs[i]!, j), p(xs[i]!, j + 1), p(xs[i - 1]!, j + 1)]
    s.quad(a, b, d, e, unit(cross(sub(e, a), sub(b, a))), j === 0 || j === N - 1 ? TINT.grey : TINT.white, 0)
  }
  // Its two ends are dark holes with a white hem.
  for (const [x, way] of [[LONG[0] + 0.35, -1], [LONG[1] - 0.35, 1]] as const) {
    const n: V3 = [f.x[0] * way, f.x[1] * way, f.x[2] * way]
    const low = atIn(f, [x, 2.62, 0])
    for (let j = 0; j < N; j++) s.quad(low, p(x, j), p(x, j + 1), low, n, TINT.black, 3)
  }
  if (eyes !== null) for (const side of sides) {
    box(s, at(f, [LONG[0] + 0.3, 3.55, side * 0.42]), [0.03, 0.3, 0.26], TINT.white, 3)
    box(s, at(f, [LONG[0] + 0.26, 3.5, side * 0.42 + eyes * 0.12]), [0.03, 0.15, 0.12], TINT.black, 3)
  }
  for (const x of HOOPS) for (let j = 0; j < N; j++) {
    const [a, b] = [p(x, j), p(x, j + 1)]
    const mid = atIn(f, [x, 2.62, 0])
    const out = (q: V3): V3 => { const n = unit(sub(q, mid)); return [q[0] + n[0] * 0.05, q[1] + n[1] * 0.05, q[2] + n[2] * 0.05] }
    const [k, l] = [out(a), out(b)]
    const side = (q: V3, d: number): V3 => [q[0] + f.x[0] * d, q[1] + f.x[1] * d, q[2] + f.x[2] * d]
    s.quad(side(k, -0.1), side(k, 0.1), side(l, 0.1), side(l, -0.1), unit(sub(k, mid)), TINT.grey, 0)
  }
}
