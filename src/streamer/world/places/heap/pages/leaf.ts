import { cross, dice, FLOATS, hex, Sink, sub, unit, type Frame, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { Distant } from '../../../../roll/props/kit'
import { BOARD } from '../../../draw/kept'
import { STUFF } from '../../../types'
import { draw, type Drawing } from './drawn'

// A sheet of paper, from crumpled to open, as one shape: a cap whose curve goes flat, and whose creases go with it. So it opens as a flower does, and closed, opening and open are the same sheet.

/** Half of it, in metres: a page of the office, 28 by 20 centimetres. */
export const HALF = [2.3, 1.65] as const
const NX = 6, NY = 4
/** How much it is curved when it is crumpled, a metre, and how much of that is left when it is open; how far its creases stand out in both. */
const BENT = [1.16, 0.13] as const, CREASED = [0.36, 0.05] as const
const papers: readonly RGB[] = [hex(0xe4dfd0), hex(0xd3dde2), hex(0xdccfae), hex(0xe0dcd3)]
const rule = hex(0x9db1c6), margin = hex(0xd99aa0), scrawl = hex(0x4a4560)

/** Words, from so far away that they are strokes: from, to, how high. */
const SCRAWL = [[-1.6, -0.5, 0.75], [-0.2, 1.5, 0.8], [-1.55, 0.9, 0.05], [-1.6, -0.7, -0.7], [-0.4, 0.5, -0.66]] as const

const mix = (a: number, b: number, u: number): number => a + (b - a) * u
/** Point (u, v) of it in metres, x to the right and y up it, z to whoever reads. */
function points(seed: number, open: number, smooth: boolean): V3[] {
  const bend = mix(BENT[0], BENT[1], open), rough = smooth ? 0 : mix(CREASED[0], CREASED[1], open), out: V3[] = []
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = (i / NX) * 2 * HALF[0] - HALF[0], v = (j / NY) * 2 * HALF[1] - HALF[1], far = Math.hypot(u, v) || 1e-6
    const k = Math.sin(far * bend) / bend / far, n = (a: number): number => (dice(seed * 57 + i * 11 + j * 131 + a) - 0.5) * 2 * rough
    out.push([u * k + n(1), v * k + n(2), (1 - Math.cos(far * bend)) / bend + n(3)])
  }
  return out
}

const drawings = new Map<string, Sink>()
function drawingOf(what: Drawing, seed: number): Sink {
  const key = `${JSON.stringify(what)} ${seed}`
  let s = drawings.get(key)
  if (!s) {
    draw((s = new Sink()), what, seed)
    // The numbers of a corner that are kept are few: the sink itself is a megabyte.
    s.data = s.data.slice(0, s.n)
    drawings.set(key, s)
  }
  return s
}

/** The sheet in the frame of its middle; `open` 0 crumpled to 1. `far`: as it is from far away. */
export function leaf(s: Sink, f: Frame, seed: number, open: number, what?: Drawing, size = 1, far = s instanceof Distant): void {
  const p = points(seed, open, far && open > 0.9), c = papers[seed % papers.length]!
  const { o, x, y, z } = f
  const corner = (q: V3, n: V3, tint: RGB, stuff: number = STUFF.paper): void => s.corner(o[0] + (x[0] * q[0] + y[0] * q[1] + z[0] * q[2]) * size, o[1] + (x[1] * q[0] + y[1] * q[1] + z[1] * q[2]) * size, o[2] + (x[2] * q[0] + y[2] * q[1] + z[2] * q[2]) * size,
    x[0] * n[0] + y[0] * n[1] + z[0] * n[2], x[1] * n[0] + y[1] * n[1] + z[1] * n[2], x[2] * n[0] + y[2] * n[1] + z[2] * n[2], tint, stuff)
  const at = (i: number, j: number): V3 => p[j * (NX + 1) + i]!, [di, dj] = far ? [NX / 2, NY / 2] : [1, 1]
  // Crumpled it is soft: each corner looks nearly where the faces round it look together, is worn white where it sticks out and dark where it lies in a fold. Open, each piece is as flat as it is.
  const soft = far ? 0 : 0.18 + 0.52 * (1 - Math.min(1, Math.max(0, open))), looks: V3[] = [], tints: RGB[] = []
  if (soft) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const [w, o_, n_, u] = [at(Math.max(0, i - 1), j), at(Math.min(NX, i + 1), j), at(i, Math.min(NY, j + 1)), at(i, Math.max(0, j - 1))], n = unit(cross(sub(o_, w), sub(n_, u))), p = at(i, j)
    const out = [0, 1, 2].reduce((sum, a) => sum + (p[a]! - (w[a]! + o_[a]! + n_[a]! + u[a]!) / 4) * n[a]!, 0), worn = 1 + Math.max(-0.2, Math.min(0.14, out * 0.55)) * soft * 1.4
    looks.push(n)
    tints.push([Math.min(1, c[0] * worn), Math.min(1, c[1] * worn), Math.min(1, c[2] * worn)])
  }
  const stuff = !far && open < 0.35 ? STUFF.crumple : STUFF.paper + (what && open > 0.5 ? BOARD : 0)
  s.room((NX / di) * (NY / dj) * 6)
  for (let j = 0; j < NY; j += dj) for (let i = 0; i < NX; i += di) {
    const [a, b, e, d] = [[i, j], [i + di, j], [i + di, j + dj], [i, j + dj]] as const
    for (const three of [[a, b, e], [a, e, d]] as const) {
      const [q, r, t] = three.map(([u, v]) => at(u, v)) as [V3, V3, V3], n = unit(cross(sub(r, q), sub(t, q)))
      for (const [u, v] of three) { const k = v * (NX + 1) + u, m = looks[k]; corner(at(u, v), m ? unit([n[0] + (m[0] - n[0]) * soft, n[1] + (m[1] - n[1]) * soft, n[2] + (m[2] - n[2]) * soft]) : n, tints[k] ?? c, stuff) }
    }
  }
  /** A flat point of the page where the page is, a hair in front of it. */
  const on = (u: number, v: number, lift: number): readonly [V3, V3] => {
    const gu = Math.max(0, Math.min(NX - 1e-4, ((u / HALF[0] + 1) / 2) * NX)), gv = Math.max(0, Math.min(NY - 1e-4, ((v / HALF[1] + 1) / 2) * NY)), i = Math.floor(gu), j = Math.floor(gv), k = gu - i, l = gv - j
    const [a, b, e, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
    const n = l <= k ? unit(cross(sub(b, a), sub(e, a))) : unit(cross(sub(e, a), sub(d, a)))
    const q = [0, 1, 2].map((m) => (l <= k ? a[m]! + (b[m]! - a[m]!) * k + (e[m]! - b[m]!) * l : a[m]! + (e[m]! - d[m]!) * k + (d[m]! - a[m]!) * l) + n[m]! * lift) as unknown as V3
    return [q, n]
  }
  if (far) {
    // Somebody has written something, in uneven lines.
    if (what) for (const [u0, u1, v] of SCRAWL) {
      const [a, b, e, d] = [on(u0, v - 0.11, 0.2), on(u1, v - 0.07, 0.2), on(u1, v + 0.13, 0.2), on(u0, v + 0.09, 0.2)]
      s.room(6)
      for (const [q, n] of [a, b, e, a, e, d]) corner(q, n, scrawl)
    }
    return
  }
  // Its lines, and the red one at its edge, bent where the page is.
  const line = (u0: number, v0: number, u1: number, v1: number, wide: number, tint: RGB): void => {
    const n = u0 === u1 ? NY : NX, [a, b] = u0 === u1 ? [wide, 0] : [0, wide]
    s.room(n * 6)
    for (let i = 0; i < n; i++) {
      const [p0, q0, p1, q1] = [mix(u0, u1, i / n), mix(v0, v1, i / n), mix(u0, u1, (i + 1) / n), mix(v0, v1, (i + 1) / n)]
      const q = [on(p0 - a, q0 - b, 0.012), on(p1 - a, q1 - b, 0.012), on(p1 + a, q1 + b, 0.012), on(p0 + a, q0 + b, 0.012)] as const
      for (const k of [0, 1, 2, 0, 2, 3]) corner(q[k]![0], q[k]![1], tint)
    }
  }
  for (let i = 0; i < 6; i++) line(-HALF[0] * 0.98, 1.05 - i * 0.46, HALF[0] * 0.98, 1.05 - i * 0.46, 0.016, rule)
  line(-1.85, -HALF[1] * 0.98, -1.85, HALF[1] * 0.98, 0.016, margin)
  if (!what) return
  const { data, n } = drawingOf(what, seed)
  s.room(n / FLOATS)
  for (let i = 0; i < n; i += FLOATS) {
    const [q, m] = on(data[i]!, data[i + 1]!, 0.03)
    corner(q, m, [data[i + 6]!, data[i + 7]!, data[i + 8]!], data[i + 9] === STUFF.written ? STUFF.written : STUFF.paper)
  }
}
